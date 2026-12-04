package service

import (
	"context"
	"errors"
	"poolscope/internal/domain"
	"sync/atomic"
	"testing"
	"time"
)

type fake struct {
	calls atomic.Int32
	gate  chan struct{}
	fail  atomic.Bool
	now   func() time.Time
}

func (f *fake) Fetch(ctx context.Context, mint string) (domain.Report, error) {
	f.calls.Add(1)
	if f.gate != nil {
		select {
		case <-f.gate:
		case <-ctx.Done():
			return domain.Report{}, ctx.Err()
		}
	}
	if f.fail.Load() {
		return domain.Report{}, errors.New("offline")
	}
	return domain.Report{Mint: mint, FetchedAt: f.now(), Pools: []domain.Pool{}, Warnings: []string{}}, nil
}
func TestConcurrentQueriesShareOneUpstreamCall(t *testing.T) {
	f := &fake{gate: make(chan struct{}), now: time.Now}
	s := New(f)
	results := make(chan error, 20)
	for range 20 {
		go func() { _, err := s.Query(context.Background(), domain.ExampleMint); results <- err }()
	}
	deadline := time.After(time.Second)
	for f.calls.Load() == 0 {
		select {
		case <-deadline:
			t.Fatal("not started")
		default:
			time.Sleep(time.Millisecond)
		}
	}
	close(f.gate)
	for range 20 {
		if err := <-results; err != nil {
			t.Fatal(err)
		}
	}
	if f.calls.Load() != 1 {
		t.Fatal("upstream amplification")
	}
}
func TestStaleCacheExpiresWithoutRefreshingTimestamp(t *testing.T) {
	now := time.Now()
	f := &fake{now: func() time.Time { return now }}
	s := New(f)
	s.now = func() time.Time { return now }
	r, err := s.Query(context.Background(), domain.ExampleMint)
	if err != nil {
		t.Fatal(err)
	}
	original := r.FetchedAt
	f.fail.Store(true)
	now = now.Add(31 * time.Second)
	r, err = s.Query(context.Background(), domain.ExampleMint)
	if err != nil || r.CacheState != "stale" || !r.FetchedAt.Equal(original) {
		t.Fatal("stale result misrepresented")
	}
	now = now.Add(5 * time.Minute)
	if _, err = s.Query(context.Background(), domain.ExampleMint); err == nil {
		t.Fatal("expired snapshot served")
	}
}
func TestCancelledWaiterDoesNotCancelOtherWaiters(t *testing.T) {
	f := &fake{gate: make(chan struct{}), now: time.Now}
	s := New(f)
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	_, err := s.Query(ctx, domain.ExampleMint)
	if !errors.Is(err, context.Canceled) {
		t.Fatal(err)
	}
	close(f.gate)
	if _, err = s.Query(context.Background(), domain.ExampleMint); err != nil {
		t.Fatal(err)
	}
	if f.calls.Load() != 1 {
		t.Fatal("duplicate shared call")
	}
}
