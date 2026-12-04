package service

import (
	"context"
	"poolscope/internal/domain"
	"sync"
	"time"
)

type Source interface {
	Fetch(context.Context, string) (domain.Report, error)
}
type flight struct {
	done   chan struct{}
	report domain.Report
	err    error
}
type Service struct {
	mu          sync.Mutex
	source      Source
	cache       map[string]domain.Report
	flights     map[string]*flight
	now         func() time.Time
	window      time.Time
	calls       int
	TTL, MaxAge time.Duration
}

func New(src Source) *Service {
	return &Service{source: src, cache: map[string]domain.Report{}, flights: map[string]*flight{}, now: time.Now, TTL: 30 * time.Second, MaxAge: 5 * time.Minute}
}

func (s *Service) Query(ctx context.Context, mint string) (domain.Report, error) {
	s.mu.Lock()
	if r, ok := s.cache[mint]; ok && s.now().Sub(r.FetchedAt) < s.TTL {
		s.mu.Unlock()
		r.CacheState = "fresh"
		return r, nil
	}
	f, exists := s.flights[mint]
	if !exists {
		if s.now().Sub(s.window) >= time.Minute {
			s.window = s.now()
			s.calls = 0
		}
		if s.calls >= 20 || len(s.flights) >= 8 {
			r, err := s.fallback(mint, domain.NewError("RATE_LIMIT", "查询较多，请一分钟后重试。", 429))
			s.mu.Unlock()
			return r, err
		}
		s.calls++
		f = &flight{done: make(chan struct{})}
		s.flights[mint] = f
		go s.load(mint, f)
	}
	s.mu.Unlock()
	select {
	case <-ctx.Done():
		return domain.Report{}, ctx.Err()
	case <-f.done:
		return f.report, f.err
	}
}

func (s *Service) load(mint string, f *flight) {
	// Shared loads outlive any one disconnected caller, but remain bounded by
	// eight seconds and eight concurrent loads so cancellation cannot amplify work.
	ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
	defer cancel()
	r, err := s.source.Fetch(ctx, mint)
	s.mu.Lock()
	defer s.mu.Unlock()
	if err == nil {
		r = domain.Analyze(r)
		r.CacheState = "live"
		if len(s.cache) >= 128 {
			oldKey := ""
			var oldest time.Time
			for k, v := range s.cache {
				if oldKey == "" || v.FetchedAt.Before(oldest) {
					oldKey = k
					oldest = v.FetchedAt
				}
			}
			delete(s.cache, oldKey)
		}
		s.cache[mint] = r
	} else {
		r, err = s.fallback(mint, err)
	}
	f.report = r
	f.err = err
	delete(s.flights, mint)
	close(f.done)
}

// Called with the mutex held. Copy warnings before appending to avoid mutating
// the immutable cached snapshot while another request is encoding it.
func (s *Service) fallback(mint string, err error) (domain.Report, error) {
	if r, ok := s.cache[mint]; ok && s.now().Sub(r.FetchedAt) <= s.MaxAge {
		r.CacheState = "stale"
		r.Warnings = append(append([]string{}, r.Warnings...), "最新查询未成功，正在展示旧数据；获取时间未刷新。")
		return r, nil
	}
	return domain.Report{}, err
}
