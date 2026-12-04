package httpapi

import (
	"context"
	"errors"
	"net/http/httptest"
	"poolscope/internal/service"
	"strings"
	"testing"
)

type brokenLimiter struct{}

func (brokenLimiter) Allow(context.Context, string) (bool, error) {
	return false, errors.New("secret backend endpoint")
}

func TestSharedLimiterFailureStopsHandler(t *testing.T) {
	h := New(service.New(neverSource{t}), t.TempDir(), Options{Limiter: brokenLimiter{}})
	w := httptest.NewRecorder()
	h.ServeHTTP(w, httptest.NewRequest("GET", "/api/v1/demo", nil))
	if w.Code != 503 || strings.Contains(w.Body.String(), "secret") || w.Header().Get("Cache-Control") != "no-store" {
		t.Fatal(w.Code, w.Body)
	}
}
func TestClientIPTrustBoundary(t *testing.T) {
	for _, tc := range []struct {
		header  string
		trusted bool
		want    string
	}{
		{"203.0.113.2", false, "192.0.2.1"}, {"203.0.113.2", true, "203.0.113.2"},
		{"::ffff:203.0.113.2", true, "203.0.113.2"}, {"2001:db8::123", true, "2001:db8::/64"},
		{"203.0.113.2, 192.0.2.3", true, ""}, {"", true, ""},
	} {
		r := httptest.NewRequest("GET", "/", nil)
		r.Header.Set("X-Vercel-Forwarded-For", tc.header)
		r.Header.Set("X-Forwarded-For", "198.51.100.5, 127.0.0.1")
		got, err := clientIP(r, tc.trusted)
		if got != tc.want || (tc.want == "") != (err != nil) {
			t.Fatal(tc, got, err)
		}
	}
}

func TestVercelIdentityCannotFallBackToUntrustedHeaders(t *testing.T) {
	r := httptest.NewRequest("GET", "/", nil)
	r.Header.Set("X-Forwarded-For", "203.0.113.2")
	r.Header.Set("X-Real-IP", "203.0.113.2")
	if _, err := clientIP(r, true); err == nil {
		t.Fatal("missing canonical identity accepted")
	}
}
