package service

import (
	"context"
	"poolscope/internal/domain"
	"time"
)

type MintChecker interface {
	Check(context.Context, string) domain.MintEvidence
}
type enriched struct {
	market Source
	chain  MintChecker
}

func WithMintEvidence(market Source, chain MintChecker) Source { return &enriched{market, chain} }

func (s *enriched) Fetch(ctx context.Context, mint string) (domain.Report, error) {
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()
	evidence := make(chan domain.MintEvidence, 1)
	go func() { evidence <- s.chain.Check(ctx, mint) }()
	r, err := s.market.Fetch(ctx, mint)
	if err != nil {
		return r, err
	}
	// Evidence is an independent observation. RPC errors remain visible in the
	// report while usable market data stays available; timestamps are not merged.
	select {
	case e := <-evidence:
		r.MintEvidence = &e
	case <-ctx.Done():
		r.MintEvidence = &domain.MintEvidence{Status: "unknown", Reason: "链上核验超时，结果未知。", Network: "unverified", Commitment: "finalized", Extensions: []string{}, CheckedAt: time.Now().UTC()}
	}
	return r, nil
}
