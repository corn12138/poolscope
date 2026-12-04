package chain

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"poolscope/internal/domain"
	"strings"
	"testing"
)

func mintFixture() map[string]any {
	return map[string]any{
		"context": map[string]any{"slot": 477247565},
		"value": map[string]any{"owner": TokenProgram, "executable": false, "data": map[string]any{
			"program": "spl-token", "parsed": map[string]any{"type": "mint", "info": map[string]any{
				"decimals": 9, "supply": "18446744073709551615", "isInitialized": true, "mintAuthority": nil, "freezeAuthority": nil,
			}},
		}},
	}
}
func account(f map[string]any) map[string]any { return f["value"].(map[string]any) }
func parsed(f map[string]any) map[string]any {
	return account(f)["data"].(map[string]any)["parsed"].(map[string]any)
}
func info(f map[string]any) map[string]any { return parsed(f)["info"].(map[string]any) }

func checkFixture(t *testing.T, fixture map[string]any, genesis string) (domain.MintEvidence, int) {
	t.Helper()
	accountCalls := 0
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var q struct {
			ID     string            `json:"id"`
			Method string            `json:"method"`
			Params []json.RawMessage `json:"params"`
		}
		if json.NewDecoder(r.Body).Decode(&q) != nil {
			t.Error("bad request")
		}
		var result any = genesis
		if q.Method == "getAccountInfo" {
			accountCalls++
			result = fixture
			if len(q.Params) != 2 || !strings.Contains(string(q.Params[1]), `"commitment":"finalized"`) || !strings.Contains(string(q.Params[1]), `"encoding":"jsonParsed"`) {
				t.Error("unbounded or wrong commitment query")
			}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"jsonrpc": "2.0", "id": q.ID, "result": result})
	}))
	defer server.Close()
	c := &Client{endpoint: server.URL, http: server.Client()}
	return c.Check(context.Background(), domain.ExampleMint), accountCalls
}

func TestVerifiesMainnetMintWithExactSupply(t *testing.T) {
	e, calls := checkFixture(t, mintFixture(), MainnetGenesis)
	if e.Status != "verified" || calls != 1 || *e.Decimals != 9 || *e.SupplyRaw != "18446744073709551615" || *e.Slot != 477247565 || e.CheckedAt.IsZero() {
		t.Fatalf("%+v", e)
	}
	if e.MintAuthority != nil || e.FreezeAuthority != nil {
		t.Fatal("revoked authorities changed")
	}
}

func TestSeparatesMintFromAccountsAndUnknownResults(t *testing.T) {
	cases := []struct {
		name, status string
		change       func(map[string]any)
	}{
		{"wallet", "not_mint", func(f map[string]any) { account(f)["owner"] = "11111111111111111111111111111111" }},
		{"token-account", "not_mint", func(f map[string]any) { parsed(f)["type"] = "account" }},
		{"multisig", "not_mint", func(f map[string]any) { parsed(f)["type"] = "multisig" }},
		{"unsupported-parser-type", "unknown", func(f map[string]any) { parsed(f)["type"] = "future-account" }},
		{"wrong-parser-cannot-prove-not-mint", "unknown", func(f map[string]any) {
			parsed(f)["type"] = "account"
			account(f)["data"].(map[string]any)["program"] = "wrong-parser"
		}},
		{"executable", "not_mint", func(f map[string]any) { account(f)["executable"] = true }},
		{"uninitialized", "uninitialized", func(f map[string]any) { info(f)["isInitialized"] = false }},
		{"null-observation", "not_found", func(f map[string]any) { f["value"] = nil }},
		{"missing-value", "unknown", func(f map[string]any) { delete(f, "value") }},
		{"missing-slot", "unknown", func(f map[string]any) { f["context"] = map[string]any{} }},
		{"zero-slot", "unknown", func(f map[string]any) { f["context"] = map[string]any{"slot": 0} }},
		{"base64-fallback", "unknown", func(f map[string]any) { account(f)["data"] = []string{"AA==", "base64"} }},
		{"missing-authority-is-not-revoked", "unknown", func(f map[string]any) { delete(info(f), "mintAuthority") }},
		{"invalid-authority", "unknown", func(f map[string]any) { info(f)["mintAuthority"] = "not-a-pubkey" }},
		{"overflow-supply", "unknown", func(f map[string]any) { info(f)["supply"] = "18446744073709551616" }},
		{"invalid-decimals", "unknown", func(f map[string]any) { info(f)["decimals"] = 256 }},
		{"missing-initialized", "unknown", func(f map[string]any) { delete(info(f), "isInitialized") }},
		{"parser-mismatch", "unknown", func(f map[string]any) { account(f)["data"].(map[string]any)["program"] = "spl-token-2022" }},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			f := mintFixture()
			tc.change(f)
			e, _ := checkFixture(t, f, MainnetGenesis)
			if e.Status != tc.status {
				t.Fatalf("expected %s: %+v", tc.status, e)
			}
		})
	}
}

func TestToken2022VerifiesOnlyBaseMint(t *testing.T) {
	f := mintFixture()
	account(f)["owner"] = Token2022Program
	account(f)["data"].(map[string]any)["program"] = "spl-token-2022"
	info(f)["extensions"] = []any{map[string]string{"extension": "transferFeeConfig"}}
	e, _ := checkFixture(t, f, MainnetGenesis)
	if e.Status != "verified" || e.Program != "Token-2022" || !strings.Contains(e.Reason, "未审计") || len(e.Extensions) != 1 {
		t.Fatalf("%+v", e)
	}
}

func TestWrongNetworkCannotVerifyMint(t *testing.T) {
	e, calls := checkFixture(t, mintFixture(), "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG")
	if e.Status != "network_mismatch" || calls != 0 {
		t.Fatalf("%+v calls=%d", e, calls)
	}
}

type transport func(*http.Request) (*http.Response, error)

func (t transport) RoundTrip(r *http.Request) (*http.Response, error) { return t(r) }

func TestTransportTimeoutIsUnknown(t *testing.T) {
	c := &Client{endpoint: PublicRPC, http: &http.Client{Transport: transport(func(*http.Request) (*http.Response, error) { return nil, context.DeadlineExceeded })}}
	e := c.Check(context.Background(), domain.ExampleMint)
	if e.Status != "unknown" || !strings.Contains(e.Reason, "超时") {
		t.Fatalf("%+v", e)
	}
}

func TestRPCProtocolErrorsNeverEscapeAsVerification(t *testing.T) {
	for _, tc := range []struct {
		name, body string
		status     int
	}{
		{"rate-limit", "secret-key", 429},
		{"wrong-id", `{"jsonrpc":"2.0","id":"wrong","result":"` + MainnetGenesis + `"}`, 200},
		{"rpc-error", `{"jsonrpc":"2.0","id":"getGenesisHash","error":{"message":"secret-key"}}`, 200},
		{"missing-result", `{"jsonrpc":"2.0","id":"getGenesisHash"}`, 200},
	} {
		t.Run(tc.name, func(t *testing.T) {
			s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				w.WriteHeader(tc.status)
				_, _ = w.Write([]byte(tc.body))
			}))
			defer s.Close()
			e := (&Client{endpoint: s.URL, http: s.Client()}).Check(context.Background(), domain.ExampleMint)
			if e.Status != "unknown" || strings.Contains(e.Reason, "secret-key") {
				t.Fatalf("unsafe result %+v", e)
			}
		})
	}
}

func TestRPCConfigDoesNotExposeSecrets(t *testing.T) {
	for _, url := range []string{"http://example.com/secret-key", "https://user:secret-key@example.com", "https://example.com/#secret-key"} {
		_, err := New(url)
		if err == nil || strings.Contains(err.Error(), "secret-key") {
			t.Fatal("unsafe config error")
		}
	}
}
