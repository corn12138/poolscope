package shared

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestRedisTransportAndRedaction(t *testing.T) {
	for _, tc := range []struct {
		name, body string
		status     int
		slow       bool
	}{
		{"valid", `{"result":["fresh","payload","123"]}`, 200, false},
		{"redis-error", `{"error":"secret-token upstream detail"}`, 200, false},
		{"invalid-json", `secret-token`, 200, false},
		{"null", `{"result":null}`, 200, false},
		{"auth", `secret-token`, 401, false},
		{"timeout", `{"result":1}`, 200, true},
		{"oversize", strings.Repeat("x", 512*1024+1), 200, false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			var calls atomic.Int32
			srv := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				calls.Add(1)
				if r.Header.Get("Authorization") != "Bearer secret-token" || r.Method != "POST" {
					t.Error("transport contract")
				}
				var cmd []any
				if json.NewDecoder(r.Body).Decode(&cmd) != nil || cmd[0] != "EVAL" {
					t.Error("command contract")
				}
				if tc.slow {
					time.Sleep(700 * time.Millisecond)
				}
				w.WriteHeader(tc.status)
				_, _ = w.Write([]byte(tc.body))
			}))
			defer srv.Close()
			c, err := NewClient(srv.URL, "secret-token")
			if err != nil {
				t.Fatal(err)
			}
			c.http = srv.Client()
			c.http.Timeout = 500 * time.Millisecond
			_, err = c.Eval(context.Background(), "return 1", nil)
			if tc.name == "valid" && err != nil {
				t.Fatal(err)
			}
			if tc.name != "valid" && (err == nil || strings.Contains(err.Error(), "secret-token")) {
				t.Fatal("unsafe error", err)
			}
			if calls.Load() != 1 {
				t.Fatal("ambiguous mutation retried")
			}
		})
	}
}

func TestRedisRejectsRedirects(t *testing.T) {
	var leaked atomic.Bool
	target := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { leaked.Store(true) }))
	defer target.Close()
	srv := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { http.Redirect(w, r, target.URL, 307) }))
	defer srv.Close()
	c, _ := NewClient(srv.URL, "secret")
	c.http.Transport = srv.Client().Transport
	_, err := c.Eval(context.Background(), "return 1", nil)
	if err == nil || leaked.Load() {
		t.Fatal("redirect leaked credentials")
	}
}
