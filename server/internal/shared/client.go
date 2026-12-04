// Package shared owns the Redis transport and atomic cross-instance policies.
package shared

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"time"
)

var ErrUnavailable = errors.New("shared state unavailable")

type Client struct {
	endpoint, token string
	http            *http.Client
}

func NewClient(endpoint, token string) (*Client, error) {
	u, err := url.Parse(endpoint)
	if err != nil || u.Scheme != "https" || u.Hostname() == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" || (u.Path != "" && u.Path != "/") || token == "" {
		return nil, errors.New("valid HTTPS Redis REST endpoint and token required")
	}
	return &Client{endpoint: endpoint, token: token, http: &http.Client{
		Timeout:       1500 * time.Millisecond,
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}}, nil
}

func (c *Client) Eval(ctx context.Context, script string, keys []string, args ...any) (json.RawMessage, error) {
	command := []any{"EVAL", script, len(keys)}
	for _, key := range keys {
		command = append(command, key)
	}
	command = append(command, args...)
	body, err := json.Marshal(command)
	if err != nil {
		return nil, ErrUnavailable
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.endpoint, bytes.NewReader(body))
	if err != nil {
		return nil, ErrUnavailable
	}
	req.Header.Set("Authorization", "Bearer "+c.token)
	req.Header.Set("Content-Type", "application/json")
	// A timed-out mutation might have committed. Retrying could double-charge
	// quotas or grant a second load; only a confirmed reply authorizes upstream I/O.
	resp, err := c.http.Do(req)
	if err != nil {
		return nil, ErrUnavailable
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return nil, ErrUnavailable
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, 512*1024+1))
	if err != nil || len(data) > 512*1024 {
		return nil, ErrUnavailable
	}
	var envelope struct {
		Result json.RawMessage `json:"result"`
		Error  string          `json:"error"`
	}
	if json.Unmarshal(data, &envelope) != nil || envelope.Error != "" || len(envelope.Result) == 0 || bytes.Equal(envelope.Result, []byte("null")) {
		return nil, ErrUnavailable
	}
	return envelope.Result, nil
}
