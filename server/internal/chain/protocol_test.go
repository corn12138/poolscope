package chain

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestAccountProtocolFailuresRemainUnknown(t *testing.T) {
	for _, tc := range []struct {
		name, body string
		status     int
	}{
		{"unauthorized", "private-secret", 401},
		{"forbidden", "private-secret", 403},
		{"unavailable", "private-secret", 503},
		{"rate-limit", "private-secret", 429},
		{"invalid-json", "<html>private-secret</html>", 200},
		{"wrong-version", `{"jsonrpc":"1.0","id":"getAccountInfo","result":{}}`, 200},
		{"wrong-id", `{"jsonrpc":"2.0","id":"getGenesisHash","result":{}}`, 200},
		{"null-result", `{"jsonrpc":"2.0","id":"getAccountInfo","result":null}`, 200},
		{"error-and-result", `{"jsonrpc":"2.0","id":"getAccountInfo","result":{},"error":{"message":"private-secret"}}`, 200},
		{"oversized", strings.Repeat(" ", 1024*1024+1), 200},
	} {
		t.Run(tc.name, func(t *testing.T) {
			s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				var q struct{ Method string }
				_ = json.NewDecoder(r.Body).Decode(&q)
				if q.Method == "getGenesisHash" {
					_ = json.NewEncoder(w).Encode(map[string]any{"jsonrpc": "2.0", "id": q.Method, "result": MainnetGenesis})
					return
				}
				w.WriteHeader(tc.status)
				_, _ = io.WriteString(w, tc.body)
			}))
			defer s.Close()
			e := (&Client{endpoint: s.URL + "/private-secret", http: s.Client()}).Check(context.Background(), "So11111111111111111111111111111111111111112")
			if e.Status != "unknown" || e.Slot != nil || e.Network != "solana-mainnet" || strings.Contains(e.Reason, "private-secret") {
				t.Fatalf("unsafe account evidence: %+v", e)
			}
		})
	}
}

func TestPrivateRPCNeverFollowsRedirect(t *testing.T) {
	var destinationCalls atomic.Int32
	destination := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		destinationCalls.Add(1)
	}))
	defer destination.Close()
	source := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.Redirect(w, r, destination.URL+"/private-secret", http.StatusTemporaryRedirect)
	}))
	defer source.Close()
	c, err := New(source.URL + "/?api-key=private-secret")
	if err != nil {
		t.Fatal(err)
	}
	// Trust the local test certificate while retaining the production redirect policy.
	c.http.Transport = source.Client().Transport
	e := c.Check(context.Background(), "So11111111111111111111111111111111111111112")
	if e.Status != "unknown" || destinationCalls.Load() != 0 || strings.Contains(e.Reason, "private-secret") {
		t.Fatal("redirect followed or private endpoint exposed")
	}
}

func TestCancellationStopsOutstandingRPC(t *testing.T) {
	started, stopped := make(chan struct{}), make(chan struct{})
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = io.Copy(io.Discard, r.Body)
		close(started)
		<-r.Context().Done()
		close(stopped)
	}))
	defer s.Close()
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	done := make(chan string, 1)
	go func() {
		e := (&Client{endpoint: s.URL, http: s.Client()}).Check(ctx, "So11111111111111111111111111111111111111112")
		done <- e.Status
	}()
	select {
	case <-started:
	case <-time.After(time.Second):
		t.Fatal("RPC did not start")
	}
	cancel()
	select {
	case status := <-done:
		if status != "unknown" {
			t.Fatal("cancelled RPC became a known result")
		}
	case <-time.After(time.Second):
		t.Fatal("client did not stop after cancellation")
	}
	select {
	case <-stopped:
	case <-time.After(time.Second):
		t.Fatal("request stayed active after cancellation")
	}
}
