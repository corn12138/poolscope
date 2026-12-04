package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"poolscope/internal/chain"
	"poolscope/internal/httpapi"
	"poolscope/internal/provider"
	"poolscope/internal/service"
	"syscall"
	"time"
)

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))
	mode := env("DATA_PROVIDER", "public")
	client, err := provider.New(mode, os.Getenv("COINGECKO_API_KEY"))
	if err != nil {
		slog.Error("configuration invalid", "error", err)
		os.Exit(1)
	}
	rpc, err := chain.New(env("SOLANA_RPC_URL", chain.PublicRPC))
	if err != nil {
		slog.Error("RPC configuration invalid", "error", err)
		os.Exit(1)
	}
	query, options, err := handlers(service.WithMintEvidence(client, rpc), rpc, mode)
	if err != nil {
		slog.Error("shared configuration invalid", "error", err)
		os.Exit(1)
	}
	addr, err := listenAddr()
	if err != nil {
		slog.Error("listen configuration invalid", "error", err)
		os.Exit(1)
	}
	server := &http.Server{Addr: addr, Handler: httpapi.New(query, env("WEB_DIR", "../web/dist"), options...), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 15 * time.Second, IdleTimeout: 60 * time.Second, MaxHeaderBytes: 16 * 1024}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	errorsC := make(chan error, 1)
	go func() {
		slog.Info("listening", "addr", server.Addr, "provider", mode)
		errorsC <- server.ListenAndServe()
	}()
	select {
	case <-ctx.Done():
	case err := <-errorsC:
		if !errors.Is(err, http.ErrServerClosed) {
			slog.Error("server failed", "error", err)
			os.Exit(1)
		}
	}
	shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := server.Shutdown(shutdown); err != nil {
		slog.Error("shutdown incomplete", "error", err)
	}
}
