package main

import (
	"bytes"
	"context"
	"encoding/json"
	"strings"
	"testing"
)

func TestInvalidConfigFailsWithoutLeakingEndpoint(t *testing.T) {
	for _, endpoint := range []string{"", "http://example.com/private-secret", "https://user:private-secret@example.com"} {
		var out, errOut bytes.Buffer
		if code := run(context.Background(), nil, endpoint, &out, &errOut); code != 2 {
			t.Fatalf("expected configuration failure, got %d", code)
		}
		if out.Len() != 0 || strings.Contains(errOut.String(), "private-secret") {
			t.Fatal("configuration failure emitted unsafe output")
		}
	}
}

func TestUnknownObservationFailsGateAndPreservesEvidence(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	var out, errOut bytes.Buffer
	code := run(ctx, nil, "https://example.com/?api-key=private-secret", &out, &errOut)
	if code != 1 || strings.Contains(out.String()+errOut.String(), "private-secret") {
		t.Fatal("unknown observation passed gate or exposed credentials")
	}
	var result struct {
		Passed   bool                    `json:"passed"`
		Evidence struct{ Status string } `json:"evidence"`
	}
	if json.Unmarshal(out.Bytes(), &result) != nil || result.Passed || result.Evidence.Status != "unknown" {
		t.Fatal("gate did not preserve unknown observation")
	}
}
