package service

import (
	"context"
	"errors"
	"poolscope/internal/domain"
	"testing"
	"time"
)

type checkerFunc func(context.Context, string) domain.MintEvidence

func (f checkerFunc) Check(ctx context.Context, mint string) domain.MintEvidence { return f(ctx, mint) }

type marketFunc func(context.Context, string) (domain.Report, error)

func (f marketFunc) Fetch(ctx context.Context, mint string) (domain.Report, error) {
	return f(ctx, mint)
}

func TestRPCFailurePreservesMarketAndSeparateTimestamp(t *testing.T) {
	marketTime := time.Now()
	chainTime := marketTime.Add(time.Second)
	s := WithMintEvidence(marketFunc(func(context.Context, string) (domain.Report, error) {
		return domain.Report{Mint: domain.ExampleMint, FetchedAt: marketTime}, nil
	}), checkerFunc(func(context.Context, string) domain.MintEvidence {
		return domain.MintEvidence{Status: "unknown", CheckedAt: chainTime}
	}))
	r, err := s.Fetch(context.Background(), domain.ExampleMint)
	if err != nil || r.Mint != domain.ExampleMint || r.MintEvidence.Status != "unknown" || !r.FetchedAt.Equal(marketTime) || !r.MintEvidence.CheckedAt.Equal(chainTime) {
		t.Fatalf("%+v %v", r, err)
	}
}
func TestMarketFailureCancelsOutstandingRPC(t *testing.T) {
	stopped := make(chan struct{})
	s := WithMintEvidence(marketFunc(func(context.Context, string) (domain.Report, error) { return domain.Report{}, errors.New("offline") }), checkerFunc(func(ctx context.Context, _ string) domain.MintEvidence {
		<-ctx.Done()
		close(stopped)
		return domain.MintEvidence{Status: "unknown"}
	}))
	_, err := s.Fetch(context.Background(), domain.ExampleMint)
	if err == nil {
		t.Fatal("market error lost")
	}
	select {
	case <-stopped:
	case <-time.After(time.Second):
		t.Fatal("RPC leaked after market failure")
	}
}
