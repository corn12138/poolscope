package provider

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"poolscope/internal/domain"
	"strings"
	"testing"
)

const raw = `{"data":[{"attributes":{"address":"11111111111111111111111111111111","name":"OTHER / SOL","base_token_price_usd":"900","quote_token_price_usd":"100.1234567890123456789","reserve_in_usd":"1000000","volume_usd":{"h24":"42"}},"relationships":{"base_token":{"data":{"id":"solana_other"}},"quote_token":{"data":{"id":"solana_So11111111111111111111111111111111111111112"}},"dex":{"data":{"id":"raydium"}}}}],"included":[]}`

func TestUsesSearchedTokenSide(t *testing.T) {
	r, err := normalize([]byte(raw), domain.ExampleMint)
	if err != nil || *r.Pools[0].PriceUSD != "100.1234567890123456789" {
		t.Fatalf("wrong quote side: %v %+v", err, r)
	}
	base := strings.ReplaceAll(raw, "solana_other", "solana_"+domain.ExampleMint)
	r, err = normalize([]byte(base), domain.ExampleMint)
	if err != nil || *r.Pools[0].PriceUSD != "900" {
		t.Fatal("wrong base side")
	}
}
func TestRejectsMalformedOrMismatchedData(t *testing.T) {
	for _, b := range []string{`{}`, `{"data":null}`, `{"data":{}}`, strings.ReplaceAll(raw, domain.ExampleMint, "other")} {
		if _, err := normalize([]byte(b), domain.ExampleMint); err == nil {
			t.Fatalf("accepted %s", b)
		}
	}
	r, err := normalize([]byte(`{"data":[]}`), domain.ExampleMint)
	if err != nil || len(r.Pools) != 0 {
		t.Fatal("empty is valid")
	}
}
func TestAuthAndHTTPFailures(t *testing.T) {
	for _, tc := range []struct {
		status int
		code   string
	}{{401, "UPSTREAM_AUTH"}, {429, "UPSTREAM_RATE_LIMIT"}, {500, "UPSTREAM_UNAVAILABLE"}} {
		t.Run(tc.code, func(t *testing.T) {
			ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if r.Header.Get("x-cg-pro-api-key") != "test-key" {
					t.Error("missing server key")
				}
				if strings.Contains(r.URL.RawQuery, "test-key") {
					t.Error("key leaked in URL")
				}
				w.WriteHeader(tc.status)
				_, _ = w.Write([]byte("test-key"))
			}))
			defer ts.Close()
			c, _ := New("pro", "test-key")
			c.base = ts.URL
			_, err := c.Fetch(context.Background(), domain.ExampleMint)
			var known *domain.Error
			if !errors.As(err, &known) || known.Code != tc.code || strings.Contains(err.Error(), "test-key") {
				t.Fatalf("unsafe error %v", err)
			}
		})
	}
}
func TestCannotStartProWithoutKey(t *testing.T) {
	if _, err := New("pro", ""); err == nil {
		t.Fatal("expected configuration failure")
	}
}

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestDeadlineIsUnknownRatherThanFailure(t *testing.T) {
	c, _ := New("public", "")
	c.http.Transport = roundTripFunc(func(*http.Request) (*http.Response, error) { return nil, context.DeadlineExceeded })
	_, err := c.Fetch(context.Background(), domain.ExampleMint)
	var known *domain.Error
	if !errors.As(err, &known) || known.Code != "UPSTREAM_TIMEOUT" || known.Status != 504 {
		t.Fatalf("%v", err)
	}
}

func TestRefusesRedirectsAndOversizedResponses(t *testing.T) {
	redirectCalls := 0
	target := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { redirectCalls++; w.WriteHeader(200) }))
	defer target.Close()
	for _, kind := range []string{"redirect", "oversized", "malformed"} {
		t.Run(kind, func(t *testing.T) {
			src := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				switch kind {
				case "redirect":
					http.Redirect(w, r, target.URL, 302)
				case "oversized":
					_, _ = w.Write([]byte(strings.Repeat(" ", 2*1024*1024+1)))
				default:
					_, _ = w.Write([]byte(`{"unexpected":"data"}`))
				}
			}))
			defer src.Close()
			c, _ := New("pro", "test-key")
			c.base = src.URL
			if _, err := c.Fetch(context.Background(), domain.ExampleMint); err == nil {
				t.Fatal("unsafe upstream response accepted")
			}
		})
	}
	if redirectCalls != 0 {
		t.Fatal("credentials could escape through redirected requests")
	}
}
