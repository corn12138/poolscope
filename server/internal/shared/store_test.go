package shared

import (
	"context"
	"encoding/json"
	"fmt"
	"poolscope/internal/testredis"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func store(t *testing.T, r Evaluator) *Store {
	t.Helper()
	s, err := NewStore(r, "test", "provider-v1", strings.Repeat("a", 32))
	if err != nil {
		t.Fatal(err)
	}
	return s
}

func TestAtomicProviderQuotaAndConcurrency(t *testing.T) {
	r := testredis.Start(t)
	a, b := store(t, r), store(t, r)
	ctx := context.Background()
	var loads atomic.Int32
	var wg sync.WaitGroup
	for i := 0; i < 40; i++ {
		wg.Go(func() {
			s := a
			if i%2 == 0 {
				s = b
			}
			d, err := s.Acquire(ctx, fmt.Sprint(i), Token())
			if err != nil {
				t.Error(err)
				return
			}
			if d.State == "load" {
				loads.Add(1)
			}
		})
	}
	wg.Wait()
	if loads.Load() != 8 {
		t.Fatalf("concurrent loads = %d", loads.Load())
	}
	// Expire the active reservations without refunding the rolling provider budget.
	_, _ = r.Command(ctx, "DEL", a.prefix+"active")
	for i := 40; i < 52; i++ {
		token := Token()
		mint := fmt.Sprint(i)
		d, err := b.Acquire(ctx, mint, token)
		if err != nil || d.State != "load" {
			t.Fatalf("load %d: %v %s", i, err, d.State)
		}
		_, err = b.Publish(ctx, mint, token, "error", []byte(`{"Status":502}`), 0)
		if err != nil {
			t.Fatal(err)
		}
	}
	d, err := a.Acquire(ctx, "final", Token())
	if err != nil || d.State != "limited" {
		t.Fatalf("provider quota bypass: %s %v", d.State, err)
	}
	_, err = r.Eval(ctx, `local values=redis.call('ZRANGE', KEYS[1], 0, -1); for _,v in ipairs(values) do redis.call('ZADD', KEYS[1], ARGV[1], v) end; return 1`, []string{a.prefix + "loads"}, time.Now().Add(-61*time.Second).UnixMilli())
	if err != nil {
		t.Fatal(err)
	}
	d, err = a.Acquire(ctx, "after-window", Token())
	if err != nil || d.State != "load" {
		t.Fatal("rolling window did not recover", d, err)
	}
}

func TestRPCQuotaCountsIndividualCalls(t *testing.T) {
	r := testredis.Start(t)
	a, b := store(t, r), store(t, r)
	ctx := context.Background()
	var wg sync.WaitGroup
	var allowed atomic.Int32
	for i := 0; i < 20; i++ {
		wg.Go(func() {
			s := a
			if i%2 == 0 {
				s = b
			}
			ok, err := s.AllowRPC(ctx)
			if err != nil {
				t.Error(err)
			}
			if ok {
				allowed.Add(1)
			}
		})
	}
	wg.Wait()
	if allowed.Load() != 8 {
		t.Fatal("RPC burst budget", allowed.Load())
	}
	_, err := r.Eval(ctx, `local values=redis.call('ZRANGE', KEYS[1], 0, -1); for _,v in ipairs(values) do redis.call('ZADD', KEYS[1], ARGV[1], v) end; return 1`, []string{a.prefix + "rpc"}, time.Now().Add(-2*time.Second).UnixMilli())
	if err != nil {
		t.Fatal(err)
	}
	ok, err := a.AllowRPC(ctx)
	if err != nil || !ok {
		t.Fatal("RPC quota did not recover")
	}
}

func TestLeaseFencingAndFailureCooldown(t *testing.T) {
	r := testredis.Start(t)
	s := store(t, r)
	ctx := context.Background()
	old, next := Token(), Token()
	d, _ := s.Acquire(ctx, "mint", old)
	if d.State != "load" {
		t.Fatal(d)
	}
	_, _ = r.Command(ctx, "PEXPIRE", s.keys("mint")[1], "1")
	time.Sleep(10 * time.Millisecond)
	d, _ = s.Acquire(ctx, "mint", next)
	if d.State != "load" {
		t.Fatal(d)
	}
	ok, err := s.Publish(ctx, "mint", old, "error", []byte(`{"Status":502}`), 0)
	if err != nil || ok {
		t.Fatal("expired owner published", err)
	}
	ok, err = s.Publish(ctx, "mint", next, "error", []byte(`{"Status":502}`), 0)
	if err != nil || !ok {
		t.Fatal("new owner rejected", err)
	}
	d, _ = s.Acquire(ctx, "mint", Token())
	if d.State != "failed" {
		t.Fatal("failure triggered new load", d)
	}
}

func TestCorruptAndFutureSnapshotsFailClosed(t *testing.T) {
	r := testredis.Start(t)
	s := store(t, r)
	ctx := context.Background()
	for _, body := range []string{"malformed", fmt.Sprintf(`{"at":%d}`, time.Now().Add(time.Hour).UnixMilli())} {
		_, _ = r.Command(ctx, "SET", s.keys("mint")[0], body, "PX", "300000")
		d, err := s.Acquire(ctx, "mint", Token())
		if err != nil || d.State != "corrupt" {
			t.Fatal("unsafe snapshot accepted", d, err)
		}
		raw, err := r.Command(ctx, "ZCARD", s.prefix+"loads")
		if err != nil || strings.TrimSpace(string(raw)) != "0" {
			t.Fatal("corruption triggered upstream reservation")
		}
	}
}

func TestSharedIngressAndPrivateKeys(t *testing.T) {
	r := testredis.Start(t)
	a, b := store(t, r), store(t, r)
	ctx := context.Background()
	var allowed atomic.Int32
	var wg sync.WaitGroup
	for i := 0; i < 80; i++ {
		wg.Go(func() {
			s := a
			if i%2 == 0 {
				s = b
			}
			ok, err := s.Allow(ctx, "192.0.2.123")
			if err != nil {
				t.Error(err)
			}
			if ok {
				allowed.Add(1)
			}
		})
	}
	wg.Wait()
	if allowed.Load() != 60 {
		t.Fatal(allowed.Load())
	}
	for i := 0; i < 240; i++ {
		ok, err := a.Allow(ctx, fmt.Sprint(i))
		if !ok || err != nil {
			t.Fatal("global quota too early", i, err)
		}
	}
	ok, err := b.Allow(ctx, "new-client")
	if err != nil || ok {
		t.Fatal("global quota bypass", err)
	}
	raw, _ := r.Command(ctx, "KEYS", "*")
	if strings.Contains(string(raw), "192.0.2.123") {
		t.Fatal("IP stored in plaintext")
	}
	var keys []string
	_ = json.Unmarshal(raw, &keys)
	for _, key := range keys {
		raw, err := r.Command(ctx, "PTTL", key)
		if err != nil || string(raw) == "-1\n" {
			t.Fatal("unbounded key", key)
		}
	}
}
