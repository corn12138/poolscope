package provider

import (
	"context"
	"errors"
	"io"
	"net/http"
	"poolscope/internal/domain"
	"time"
)

type Client struct {
	base, key, header, source, sourceURL string
	http                                 *http.Client
}

func New(mode, key string) (*Client, error) {
	c := &Client{key: key, http: &http.Client{Timeout: 8 * time.Second, CheckRedirect: func(_ *http.Request, _ []*http.Request) error { return http.ErrUseLastResponse }}}
	switch mode {
	case "public":
		c.base = "https://api.geckoterminal.com/api/v2"
		c.source = "GeckoTerminal"
		c.sourceURL = "https://www.geckoterminal.com/"
	case "demo":
		c.base = "https://api.coingecko.com/api/v3/onchain"
		c.header = "x-cg-demo-api-key"
		c.source = "CoinGecko API"
		c.sourceURL = "https://www.coingecko.com/en/api"
	case "pro":
		c.base = "https://pro-api.coingecko.com/api/v3/onchain"
		c.header = "x-cg-pro-api-key"
		c.source = "CoinGecko API"
		c.sourceURL = "https://www.coingecko.com/en/api"
	default:
		return nil, errors.New("DATA_PROVIDER must be public, demo or pro")
	}
	if mode != "public" && key == "" {
		return nil, errors.New("COINGECKO_API_KEY is required for demo/pro")
	}
	return c, nil
}

func (c *Client) Fetch(ctx context.Context, mint string) (domain.Report, error) {
	u := c.base + "/networks/solana/tokens/" + mint + "/pools?include=base_token,quote_token,dex&page=1"
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, u, nil)
	if err != nil {
		return domain.Report{}, err
	}
	req.Header.Set("Accept", "application/json")
	if c.header != "" {
		req.Header.Set(c.header, c.key)
	}
	resp, err := c.http.Do(req)
	if err != nil {
		if errors.Is(err, context.DeadlineExceeded) {
			return domain.Report{}, domain.NewError("UPSTREAM_TIMEOUT", "查询超时，数据结果未知。请稍后重试。", 504)
		}
		return domain.Report{}, domain.NewError("UPSTREAM_UNAVAILABLE", "暂时无法连接数据源，请稍后重试。", 502)
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case 200:
	case 404:
		return domain.Report{Mint: mint, Name: "未收录代币", Symbol: "TOKEN", Pools: []domain.Pool{}, Warnings: []string{}, Source: c.source, SourceURL: c.sourceURL, FetchedAt: time.Now().UTC(), SampleLimit: 20}, nil
	case 429:
		return domain.Report{}, domain.NewError("UPSTREAM_RATE_LIMIT", "数据源请求额度暂时受限，请一分钟后重试。", 429)
	case 401, 403:
		return domain.Report{}, domain.NewError("UPSTREAM_AUTH", "数据源授权不可用，请联系维护者。", 503)
	default:
		return domain.Report{}, domain.NewError("UPSTREAM_UNAVAILABLE", "数据源暂时不可用，请稍后重试。", 502)
	}
	// Never relay provider error bodies: they may contain request details or credentials.
	b, err := io.ReadAll(io.LimitReader(resp.Body, 2*1024*1024+1))
	if err != nil || len(b) > 2*1024*1024 {
		return domain.Report{}, invalidData()
	}
	r, err := normalize(b, mint)
	if err != nil {
		return r, err
	}
	r.Source = c.source
	r.SourceURL = c.sourceURL
	r.FetchedAt = time.Now().UTC()
	return r, nil
}
