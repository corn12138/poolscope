package shared

import (
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"regexp"
	"strconv"
)

//go:embed acquire.lua
var acquireScript string

//go:embed publish.lua
var publishScript string

//go:embed ingress.lua
var ingressScript string

//go:embed rpc.lua
var rpcScript string

type Store struct {
	client                        Evaluator
	prefix, cachePrefix, ipSecret string
}

type Evaluator interface {
	Eval(context.Context, string, []string, ...any) (json.RawMessage, error)
}

type Decision struct {
	State, Cached, Failure string
	Now                    int64
}

func NewStore(c Evaluator, namespace, identity, ipSecret string) (*Store, error) {
	if !regexp.MustCompile(`^[a-zA-Z0-9_-]{1,64}$`).MatchString(namespace) || len(ipSecret) < 32 || identity == "" {
		return nil, fmt.Errorf("shared namespace, cache identity and 32-byte IP hash secret required")
	}
	h := sha256.Sum256([]byte(identity))
	// Braces keep every atomic-script key in one Redis cluster slot. Provider
	// quota keys deliberately omit deployment IDs and cache schema versions.
	p := "poolscope:{" + namespace + "}:"
	return &Store{c, p, p + "v1:solana-mainnet:" + hex.EncodeToString(h[:8]) + ":", ipSecret}, nil
}

func Token() string {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		panic("secure randomness unavailable")
	}
	return hex.EncodeToString(b[:])
}

func (s *Store) keys(mint string) []string {
	base := s.cachePrefix + mint
	return []string{base + ":report", base + ":lease", base + ":failure", s.prefix + "loads", s.prefix + "active"}
}

func (s *Store) Acquire(ctx context.Context, mint, token string) (Decision, error) {
	raw, err := s.client.Eval(ctx, acquireScript, s.keys(mint), token)
	if err != nil {
		return Decision{}, err
	}
	var parts []string
	if json.Unmarshal(raw, &parts) != nil || len(parts) < 3 {
		return Decision{}, ErrUnavailable
	}
	now, err := strconv.ParseInt(parts[2], 10, 64)
	if err != nil {
		return Decision{}, ErrUnavailable
	}
	d := Decision{State: parts[0], Cached: parts[1], Now: now}
	if len(parts) > 3 {
		d.Failure = parts[3]
	}
	return d, nil
}

func (s *Store) Publish(ctx context.Context, mint, token, kind string, data []byte, at int64) (bool, error) {
	raw, err := s.client.Eval(ctx, publishScript, s.keys(mint), token, kind, string(data), at)
	if err != nil {
		return false, err
	}
	var n int
	if json.Unmarshal(raw, &n) != nil || (n != 0 && n != 1) {
		return false, ErrUnavailable
	}
	return n == 1, nil
}

// Allow stores only an HMAC of the normalized IP. Redis contains neither raw
// addresses nor a reversible unsalted hash, and unused identities expire.
func (s *Store) Allow(ctx context.Context, ip string) (bool, error) {
	h := hmac.New(sha256.New, []byte(s.ipSecret))
	_, _ = h.Write([]byte(ip))
	keys := []string{s.prefix + "ingress", s.prefix + "ip:" + hex.EncodeToString(h.Sum(nil))}
	raw, err := s.client.Eval(ctx, ingressScript, keys, Token())
	if err != nil {
		return false, err
	}
	var n int
	if json.Unmarshal(raw, &n) != nil || (n != 0 && n != 1) {
		return false, ErrUnavailable
	}
	return n == 1, nil
}

// AllowRPC applies to each HTTP RPC call, rather than each report (which makes
// two RPC calls). Eight calls/second leaves headroom under Helius Free's quota.
func (s *Store) AllowRPC(ctx context.Context) (bool, error) {
	raw, err := s.client.Eval(ctx, rpcScript, []string{s.prefix + "rpc"}, Token())
	if err != nil {
		return false, err
	}
	var n int
	if json.Unmarshal(raw, &n) != nil || (n != 0 && n != 1) {
		return false, ErrUnavailable
	}
	return n == 1, nil
}
