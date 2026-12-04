package service

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"poolscope/internal/domain"
	"poolscope/internal/shared"
	"time"
)

type Distributed struct {
	source Source
	store  *shared.Store
}
type snapshot struct {
	At     int64         `json:"at"`
	Report domain.Report `json:"report"`
}

func NewDistributed(src Source, store *shared.Store) *Distributed { return &Distributed{src, store} }

func unavailable() error {
	return domain.NewError("SHARED_UNAVAILABLE", "共享缓存暂时不可用，查询未完成，请稍后重试。", 503)
}

func (s *Distributed) Query(ctx context.Context, mint string) (domain.Report, error) {
	ctx, cancel := context.WithTimeout(ctx, 11*time.Second)
	defer cancel()
	token := shared.Token()
	for attempt := 0; ; attempt++ {
		d, err := s.store.Acquire(ctx, mint, token)
		if err != nil {
			return domain.Report{}, unavailable()
		}
		switch d.State {
		case "fresh":
			return cached(d, mint, "fresh")
		case "load":
			slog.Info("cache", "decision", "load")
			return s.loadShared(ctx, mint, token, d)
		case "limited":
			return staleOrError(d, mint, domain.NewError("RATE_LIMIT", "查询较多，请一分钟后重试。", 429))
		case "failed":
			var cause domain.Error
			if json.Unmarshal([]byte(d.Failure), &cause) != nil || cause.Status < 400 || cause.Status > 599 {
				return domain.Report{}, unavailable()
			}
			return staleOrError(d, mint, &cause)
		case "wait":
			// Backoff bounds Redis work while a different instance owns the load.
			delay := min(time.Duration(attempt+1)*250*time.Millisecond, time.Second)
			timer := time.NewTimer(delay)
			select {
			case <-timer.C:
			case <-ctx.Done():
				timer.Stop()
				return staleOrError(d, mint, domain.NewError("UPSTREAM_TIMEOUT", "查询超时，数据结果未知。请稍后重试。", 504))
			}
		default:
			return domain.Report{}, unavailable()
		}
	}
}

func cached(d shared.Decision, mint, state string) (domain.Report, error) {
	var value snapshot
	if json.Unmarshal([]byte(d.Cached), &value) != nil || value.Report.Mint != mint || value.At != value.Report.FetchedAt.UnixMilli() || d.Now < value.At || d.Now-value.At > 300000 || (state == "fresh" && d.Now-value.At >= 30000) {
		return domain.Report{}, unavailable()
	}
	r := value.Report
	r.CacheState = state
	if state == "stale" {
		r.Warnings = append(r.Warnings, "最新查询未成功，正在展示旧数据；获取时间未刷新。")
	}
	return r, nil
}

func staleOrError(d shared.Decision, mint string, err error) (domain.Report, error) {
	if d.Cached != "" {
		// Include time spent waiting/loading; a snapshot may expire in flight.
		d.Now = max(d.Now, time.Now().UnixMilli())
		if r, cacheErr := cached(d, mint, "stale"); cacheErr == nil {
			return r, nil
		}
	}
	return domain.Report{}, err
}

func (s *Distributed) loadShared(ctx context.Context, mint, token string, d shared.Decision) (domain.Report, error) {
	// Request cancellation can stop serverless work. The lease remains fenced and
	// expires automatically even when the process freezes before cleanup.
	loadCtx, cancel := context.WithTimeout(ctx, 8*time.Second)
	r, err := s.source.Fetch(loadCtx, mint)
	cancel()
	if err != nil {
		cause := &domain.Error{Code: "UPSTREAM_UNAVAILABLE", Message: "数据源暂时不可用，请稍后重试。", Status: 502}
		var known *domain.Error
		if errors.As(err, &known) {
			cause = known
		}
		body, _ := json.Marshal(cause)
		_, publishErr := s.store.Publish(ctx, mint, token, "error", body, 0)
		if publishErr != nil {
			slog.Warn("cache", "decision", "failure_publish_unavailable")
		}
		return staleOrError(d, mint, cause)
	}
	r = domain.Analyze(r)
	r.CacheState = "live"
	if r.Mint != mint || r.FetchedAt.IsZero() || time.Since(r.FetchedAt) < 0 || time.Since(r.FetchedAt) > 5*time.Minute {
		return domain.Report{}, unavailable()
	}
	body, err := json.Marshal(snapshot{At: r.FetchedAt.UnixMilli(), Report: r})
	if err != nil || len(body) > 256*1024 {
		return domain.Report{}, unavailable()
	}
	ok, err := s.store.Publish(ctx, mint, token, "report", body, r.FetchedAt.UnixMilli())
	if err != nil || !ok {
		// The live observation is valid, but cannot be called cached. Reserved
		// quota and lease TTL still prevent retries from escaping the budget.
		slog.Warn("cache", "decision", "publish_unavailable")
	}
	return r, nil
}
