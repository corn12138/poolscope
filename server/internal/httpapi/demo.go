package httpapi

import (
	"poolscope/internal/domain"
	"time"
)

func ptr(s string) *string { return &s }

func demo() domain.Report {
	return domain.Analyze(domain.Report{Mint: domain.ExampleMint, Name: "Wrapped SOL · 模拟样本", Symbol: "SOL", Source: "Synthetic demo", SourceURL: "", CacheState: "demo", FetchedAt: time.Date(2026, 12, 1, 0, 0, 0, 0, time.UTC), SampleLimit: 20, Warnings: []string{"这是用于交互验收的合成样本，不代表真实市场。"}, Pools: []domain.Pool{
		{Address: "11111111111111111111111111111111", Name: "SOL / USDC", Dex: "示例 DEX A", PriceUSD: ptr("100.00000001"), LiquidityUSD: ptr("8200000"), Volume24hUSD: ptr("2300000")},
		{Address: "11111111111111111111111111111112", Name: "SOL / USDT", Dex: "示例 DEX B", PriceUSD: ptr("100.25"), LiquidityUSD: ptr("1500000"), Volume24hUSD: ptr("820000")},
		{Address: "11111111111111111111111111111113", Name: "SOL / TOKEN", Dex: "示例 DEX C", PriceUSD: ptr("104.8"), LiquidityUSD: ptr("300000"), Volume24hUSD: ptr("24000")},
	}})
}
