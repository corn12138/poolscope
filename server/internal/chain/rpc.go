package chain

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"poolscope/internal/domain"
	"time"
)

const MainnetGenesis = "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d"
const PublicRPC = "https://api.mainnet.solana.com"
const TokenProgram = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
const Token2022Program = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"

type Client struct {
	endpoint string
	http     *http.Client
	gate     RequestGate
}

type RequestGate interface {
	AllowRPC(context.Context) (bool, error)
}

// SetRequestGate is configured once at startup, before any concurrent Check.
func (c *Client) SetRequestGate(gate RequestGate) { c.gate = gate }

func New(endpoint string) (*Client, error) {
	u, err := url.Parse(endpoint)
	if err != nil || u.Scheme != "https" || u.Hostname() == "" || u.User != nil || u.Fragment != "" {
		return nil, errors.New("SOLANA_RPC_URL must be an HTTPS endpoint without userinfo or fragment")
	}
	return &Client{endpoint: endpoint, http: &http.Client{Timeout: 5 * time.Second, CheckRedirect: func(_ *http.Request, _ []*http.Request) error { return http.ErrUseLastResponse }}}, nil
}

func (c *Client) Check(ctx context.Context, mint string) (e domain.MintEvidence) {
	e = domain.MintEvidence{Status: "unknown", Reason: "链上账户尚未核验。", Network: "unverified", Commitment: "finalized", Extensions: []string{}}
	defer func() { e.CheckedAt = time.Now().UTC() }()
	if !domain.ValidAddress(mint) {
		e.Reason = "地址格式无效，未请求 RPC。"
		return
	}
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	var genesis string
	if err := c.call(ctx, "getGenesisHash", []any{}, &genesis); err != nil {
		e.Reason = err.Error()
		return
	}
	if !domain.ValidAddress(genesis) {
		e.Reason = "RPC 网络标识格式异常，无法核验。"
		return
	}
	e.GenesisHash = genesis
	// Compare the full genesis hash, not its shortened CAIP identifier. A valid
	// mint on devnet must never validate a market snapshot labelled mainnet.
	if genesis != MainnetGenesis {
		e.Status = "network_mismatch"
		e.Reason = "RPC 网络与 Solana 主网不匹配，未核验账户。"
		return
	}
	e.Network = "solana-mainnet"
	var result accountResult
	if err := c.call(ctx, "getAccountInfo", []any{mint, map[string]string{"encoding": "jsonParsed", "commitment": "finalized"}}, &result); err != nil {
		e.Reason = err.Error()
		return
	}
	return parseAccount(result, e)
}

func (c *Client) call(ctx context.Context, method string, params []any, out any) error {
	if c.gate != nil {
		allowed, err := c.gate.AllowRPC(ctx)
		if err != nil {
			return errors.New("RPC 配额服务暂时不可用，账户核验结果未知。")
		}
		if !allowed {
			return errors.New("RPC 暂时限流，账户核验结果未知。")
		}
	}
	body, _ := json.Marshal(map[string]any{"jsonrpc": "2.0", "id": method, "method": method, "params": params})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.endpoint, bytes.NewReader(body))
	if err != nil {
		return errors.New("RPC 请求无法建立。")
	}
	req.Header.Set("Content-Type", "application/json")
	response, err := c.http.Do(req)
	if err != nil {
		return rpcError(err)
	}
	defer response.Body.Close()
	if response.StatusCode == 429 {
		return errors.New("RPC 暂时限流，账户核验结果未知。")
	}
	if response.StatusCode != 200 {
		return errors.New("RPC 暂时不可用，账户核验结果未知。")
	}
	data, err := io.ReadAll(io.LimitReader(response.Body, 1024*1024+1))
	if err != nil {
		return rpcError(err)
	}
	if len(data) > 1024*1024 {
		return errors.New("RPC 响应过大，未使用该数据。")
	}
	var envelope struct {
		JSONRPC string          `json:"jsonrpc"`
		ID      string          `json:"id"`
		Result  json.RawMessage `json:"result"`
		Error   json.RawMessage `json:"error"`
	}
	if json.Unmarshal(data, &envelope) != nil || envelope.JSONRPC != "2.0" || envelope.ID != method {
		return errors.New("RPC 响应格式或请求标识不匹配。")
	}
	if len(envelope.Error) > 0 && string(envelope.Error) != "null" {
		return errors.New("RPC 返回查询错误，账户核验结果未知。")
	}
	if len(envelope.Result) == 0 || string(envelope.Result) == "null" || json.Unmarshal(envelope.Result, out) != nil {
		return errors.New("RPC 响应字段不完整，账户核验结果未知。")
	}
	return nil
}

func rpcError(err error) error {
	if errors.Is(err, context.DeadlineExceeded) {
		return errors.New("RPC 查询超时，账户核验结果未知。")
	}
	// A private RPC URL can contain credentials. Transport errors and response
	// bodies stay server-side and are never included in diagnostics or exports.
	return errors.New("无法完成 RPC 查询，账户核验结果未知。")
}
