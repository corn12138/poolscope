package service

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"poolscope/internal/domain"
	"poolscope/internal/shared"
	"poolscope/internal/testredis"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

type countedSource struct {
	calls   atomic.Int32
	delay   time.Duration
	failure bool
}

func (s *countedSource) Fetch(ctx context.Context, mint string) (domain.Report, error) {
	s.calls.Add(1)
	select {
	case <-time.After(s.delay):
	case <-ctx.Done():
		return domain.Report{}, ctx.Err()
	}
	if s.failure {
		return domain.Report{}, domain.NewError("UPSTREAM_UNAVAILABLE", "数据源暂时不可用。", 502)
	}
	return domain.Report{Mint: mint, FetchedAt: time.Now().UTC(), Pools: []domain.Pool{}, Warnings: []string{}, SampleLimit: 20}, nil
}
func newShared(t *testing.T, r shared.Evaluator) *shared.Store {
	t.Helper()
	s, err := shared.NewStore(r, "service-test", "provider-v1", strings.Repeat("x", 32))
	if err != nil {
		t.Fatal(err)
	}
	return s
}

func TestDistributedCoalescesAcrossInstances(t *testing.T) {
	r := testredis.Start(t)
	src := &countedSource{delay: 100 * time.Millisecond}
	a, b := NewDistributed(src, newShared(t, r)), NewDistributed(src, newShared(t, r))
	var wg sync.WaitGroup
	reports := make(chan domain.Report, 16)
	for i := 0; i < 16; i++ {
		wg.Go(func() {
			s := a
			if i%2 == 0 {
				s = b
			}
			report, err := s.Query(context.Background(), domain.ExampleMint)
			if err != nil {
				t.Error(err)
				return
			}
			reports <- report
		})
	}
	wg.Wait()
	close(reports)
	if src.calls.Load() != 1 {
		t.Fatalf("upstream amplification: %d", src.calls.Load())
	}
	var first time.Time
	for report := range reports {
		if first.IsZero() {
			first = report.FetchedAt
		}
		if !report.FetchedAt.Equal(first) {
			t.Fatal("snapshot changed")
		}
	}
	report, err := b.Query(context.Background(), domain.ExampleMint)
	if err != nil || report.CacheState != "fresh" || !report.FetchedAt.Equal(first) {
		t.Fatal(report.CacheState, err)
	}
}

func TestDistributedStaleAndExpiry(t *testing.T) {
	r := testredis.Start(t)
	src := &countedSource{failure: true}
	s := NewDistributed(src, newShared(t, r))
	ctx := context.Background()
	for _, age := range []time.Duration{time.Minute, 6 * time.Minute} {
		mint := fmt.Sprint(age)
		token := shared.Token()
		d, err := s.store.Acquire(ctx, mint, token)
		if err != nil || d.State != "load" {
			t.Fatal(d, err)
		}
		// Seed the previous successful snapshot through Redis, independent of the failed source.
		at := time.Now().Add(-age).UTC()
		body, _ := json.Marshal(snapshot{At: at.UnixMilli(), Report: domain.Report{Mint: mint, FetchedAt: at}})
		raw, _ := r.Command(ctx, "KEYS", "*:"+mint+":lease")
		var keys []string
		_ = json.Unmarshal(raw, &keys)
		base := strings.TrimSuffix(keys[0], ":lease")
		_, _ = r.Command(ctx, "SET", base+":report", string(body), "PX", "300000")
		_, _ = r.Command(ctx, "DEL", base+":lease")
		report, err := s.Query(ctx, mint)
		if age == time.Minute {
			if err != nil || report.CacheState != "stale" || !report.FetchedAt.Equal(at) || len(report.Warnings) != 1 {
				t.Fatal("invalid stale", report, err)
			}
		} else if err == nil {
			t.Fatal("expired snapshot served")
		}
		before := src.calls.Load()
		_, _ = s.Query(ctx, mint)
		if src.calls.Load() != before {
			t.Fatal("failure cooldown ignored")
		}
	}
}

type downRedis struct{}

func (downRedis) Eval(context.Context, string, []string, ...any) (json.RawMessage, error) {
	return nil, shared.ErrUnavailable
}
func TestDistributedFailClosed(t *testing.T) {
	src := &countedSource{}
	s := NewDistributed(src, newShared(t, downRedis{}))
	_, err := s.Query(context.Background(), domain.ExampleMint)
	var e *domain.Error
	if !errors.As(err, &e) || e.Status != 503 || src.calls.Load() != 0 {
		t.Fatal("failed open", err)
	}
}

func TestCanceledFollowerDoesNotCancelLeader(t *testing.T) {
	r := testredis.Start(t)
	src := &countedSource{delay: 300 * time.Millisecond}
	s := NewDistributed(src, newShared(t, r))
	done := make(chan error, 1)
	go func() { _, err := s.Query(context.Background(), domain.ExampleMint); done <- err }()
	deadline := time.Now().Add(time.Second)
	for src.calls.Load() == 0 && time.Now().Before(deadline) {
		time.Sleep(time.Millisecond)
	}
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	_, err := NewDistributed(src, newShared(t, r)).Query(ctx, domain.ExampleMint)
	if err == nil {
		t.Fatal("canceled follower succeeded")
	}
	if err := <-done; err != nil {
		t.Fatal("leader canceled", err)
	}
	if src.calls.Load() != 1 {
		t.Fatal("duplicate load")
	}
}
