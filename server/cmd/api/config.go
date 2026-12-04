package main

import (
	"errors"
	"net"
	"os"
	"poolscope/internal/chain"
	"poolscope/internal/httpapi"
	"poolscope/internal/service"
	"poolscope/internal/shared"
	"strconv"
)

func handlers(src service.Source, rpc *chain.Client, mode string) (httpapi.Querier, []httpapi.Options, error) {
	// Vercel's native Upstash integration injects KV_* names; standalone
	// Upstash uses UPSTASH_*. Never combine credentials from different pairs.
	url, token := os.Getenv("UPSTASH_REDIS_REST_URL"), os.Getenv("UPSTASH_REDIS_REST_TOKEN")
	if url == "" && token == "" {
		url, token = os.Getenv("KV_REST_API_URL"), os.Getenv("KV_REST_API_TOKEN")
	}
	cloud := os.Getenv("VERCEL") == "1"
	if url == "" && token == "" && !cloud {
		return service.New(src), nil, nil
	}
	client, err := shared.NewClient(url, token)
	if err != nil {
		return nil, nil, err
	}
	store, err := shared.NewStore(client, os.Getenv("SHARED_NAMESPACE"), "pools20-finalized-v1:"+mode, os.Getenv("IP_HASH_SECRET"))
	if err != nil {
		return nil, nil, err
	}
	rpc.SetRequestGate(store)
	return service.NewDistributed(src, store), []httpapi.Options{{Limiter: store, TrustVercel: cloud}}, nil
}

func listenAddr() (string, error) {
	if port := os.Getenv("PORT"); port != "" {
		n, err := strconv.Atoi(port)
		if err != nil || n < 1 || n > 65535 {
			return "", errors.New("PORT must be a valid TCP port")
		}
		return net.JoinHostPort("0.0.0.0", port), nil
	}
	return env("LISTEN_ADDR", "127.0.0.1:18087"), nil
}
