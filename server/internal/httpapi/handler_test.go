package httpapi

import (
	"context"
	"net/http/httptest"
	"poolscope/internal/domain"
	"poolscope/internal/service"
	"strings"
	"testing"
)

type neverSource struct{ t *testing.T }

func (n neverSource) Fetch(context.Context, string) (domain.Report, error) {
	n.t.Error("invalid input reached upstream")
	return domain.Report{}, nil
}
func TestInvalidMintAndResponseHeaders(t *testing.T) {
	h := New(service.New(neverSource{t}), t.TempDir())
	w := httptest.NewRecorder()
	h.ServeHTTP(w, httptest.NewRequest("GET", "/api/v1/tokens/not-a-mint/pools", nil))
	if w.Code != 400 || !strings.Contains(w.Body.String(), "INVALID_ADDRESS") {
		t.Fatalf("%d %s", w.Code, w.Body)
	}
	if w.Header().Get("X-Request-ID") == "" || w.Header().Get("Cache-Control") != "no-store" {
		t.Fatal("missing trace/cache headers")
	}
}
func TestDemoIsExplicit(t *testing.T) {
	h := New(service.New(neverSource{t}), t.TempDir())
	w := httptest.NewRecorder()
	h.ServeHTTP(w, httptest.NewRequest("GET", "/api/v1/demo", nil))
	if w.Code != 200 || !strings.Contains(w.Body.String(), `"cacheState":"demo"`) {
		t.Fatal(w.Body)
	}
}
func TestUntrustedForwardedHeaderCannotBypassQuota(t *testing.T) {
	h := New(service.New(neverSource{t}), t.TempDir())
	for i := 0; i < 61; i++ {
		r := httptest.NewRequest("GET", "/api/v1/demo", nil)
		r.Header.Set("X-Forwarded-For", strings.Repeat("1", i))
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if i == 60 && (w.Code != 429 || w.Header().Get("Retry-After") != "60") {
			t.Fatal("quota bypass")
		}
	}
}
