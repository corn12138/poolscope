package main

import (
	"context"
	"poolscope/internal/chain"
	"poolscope/internal/domain"
	"testing"
)

type unusedSource struct{}

func (unusedSource) Fetch(context.Context, string) (domain.Report, error) {
	panic("unexpected upstream call")
}
func TestCloudRequiresSharedConfiguration(t *testing.T) {
	t.Setenv("VERCEL", "1")
	t.Setenv("UPSTASH_REDIS_REST_URL", "")
	t.Setenv("UPSTASH_REDIS_REST_TOKEN", "")
	t.Setenv("KV_REST_API_URL", "")
	t.Setenv("KV_REST_API_TOKEN", "")
	rpc, _ := chain.New(chain.PublicRPC)
	if _, _, err := handlers(unusedSource{}, rpc, "public"); err == nil {
		t.Fatal("cloud started without shared quota")
	}
	t.Setenv("VERCEL", "")
	if _, _, err := handlers(unusedSource{}, rpc, "public"); err != nil {
		t.Fatal(err)
	}
}
func TestPlatformPortWinsOverLocalAddress(t *testing.T) {
	t.Setenv("PORT", "3000")
	t.Setenv("LISTEN_ADDR", "127.0.0.1:18087")
	if got, err := listenAddr(); err != nil || got != "0.0.0.0:3000" {
		t.Fatal(got, err)
	}
	t.Setenv("PORT", "bad")
	if _, err := listenAddr(); err == nil {
		t.Fatal("invalid PORT accepted")
	}
}
