package chain

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"poolscope/internal/domain"
	"strings"
	"sync/atomic"
	"testing"
)

type deniedGate struct{ err error }

func (g deniedGate) AllowRPC(context.Context) (bool, error) { return false, g.err }
func TestRPCGateFailureAndLimitNeverSendRequest(t *testing.T) {
	var calls atomic.Int32
	srv := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { calls.Add(1) }))
	defer srv.Close()
	for _, err := range []error{nil, errors.New("private-endpoint-secret")} {
		c, _ := New(srv.URL)
		c.http = srv.Client()
		c.SetRequestGate(deniedGate{err})
		e := c.Check(context.Background(), domain.ExampleMint)
		if e.Status != "unknown" || strings.Contains(e.Reason, "secret") || calls.Load() != 0 {
			t.Fatal("RPC gate failed open", e)
		}
	}
}
