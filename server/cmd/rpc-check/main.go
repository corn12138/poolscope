// rpc-check exercises the same bounded, read-only client used by the API.
package main

import (
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"os"
	"os/signal"
	"poolscope/internal/chain"
	"poolscope/internal/domain"
	"syscall"
	"time"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	os.Exit(run(ctx, os.Args[1:], os.Getenv("SOLANA_RPC_URL"), os.Stdout, os.Stderr))
}

func run(ctx context.Context, args []string, endpoint string, stdout, stderr io.Writer) int {
	flags := flag.NewFlagSet("rpc-check", flag.ContinueOnError)
	flags.SetOutput(stderr)
	mint := flags.String("mint", domain.ExampleMint, "public account address to check")
	expect := flags.String("expect", "verified", "required status: verified or not_mint")
	if err := flags.Parse(args); err != nil {
		return 2
	}
	if flags.NArg() != 0 || !domain.ValidAddress(*mint) || (*expect != "verified" && *expect != "not_mint") {
		fmt.Fprintln(stderr, "invalid account address or expected status")
		return 2
	}
	// Never fall back to a public endpoint: a deployment gate must exercise
	// exactly the configured provider, without printing credential-bearing URLs.
	if endpoint == "" {
		fmt.Fprintln(stderr, "SOLANA_RPC_URL is required")
		return 2
	}
	client, err := chain.New(endpoint)
	if err != nil {
		fmt.Fprintln(stderr, err)
		return 2
	}
	start := time.Now()
	evidence := client.Check(ctx, *mint)
	passed := evidence.Status == *expect && evidence.Network == "solana-mainnet"
	result := struct {
		Address    string              `json:"address"`
		Expected   string              `json:"expectedStatus"`
		Passed     bool                `json:"passed"`
		DurationMS int64               `json:"durationMs"`
		Evidence   domain.MintEvidence `json:"evidence"`
	}{*mint, *expect, passed, time.Since(start).Milliseconds(), evidence}
	if err := json.NewEncoder(stdout).Encode(result); err != nil {
		fmt.Fprintln(stderr, "could not write RPC evidence")
		return 1
	}
	if !passed {
		return 1
	}
	return 0
}
