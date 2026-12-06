package provider

import (
	"encoding/json"
	"poolscope/internal/domain"
	"strings"
	"testing"
)

func TestBoundedDisplayMetadata(t *testing.T) {
	for _, test := range []struct {
		name   string
		mutate func(map[string]any)
	}{
		{"pool name", func(doc map[string]any) {
			doc["data"].([]any)[0].(map[string]any)["attributes"].(map[string]any)["name"] = strings.Repeat("x", 301)
		}},
		{"dex", func(doc map[string]any) {
			doc["data"].([]any)[0].(map[string]any)["relationships"].(map[string]any)["dex"].(map[string]any)["data"].(map[string]any)["id"] = strings.Repeat("x", 101)
		}},
		{"token symbol", func(doc map[string]any) {
			doc["included"] = []any{map[string]any{"id": "solana_" + domain.ExampleMint, "attributes": map[string]any{"name": "SOL", "symbol": strings.Repeat("x", 101)}}}
		}},
		{"astral token name", func(doc map[string]any) {
			doc["included"] = []any{map[string]any{"id": "solana_" + domain.ExampleMint, "attributes": map[string]any{"name": strings.Repeat("🌊", 151), "symbol": "SOL"}}}
		}},
	} {
		t.Run(test.name, func(t *testing.T) {
			var doc map[string]any
			if err := json.Unmarshal([]byte(raw), &doc); err != nil {
				t.Fatal(err)
			}
			test.mutate(doc)
			body, _ := json.Marshal(doc)
			if _, err := normalize(body, domain.ExampleMint); err == nil {
				t.Fatal("unbounded metadata accepted")
			}
		})
	}
	if !boundedText(strings.Repeat("🌊", 150), 300) || !boundedText("中文", 2) {
		t.Fatal("valid Unicode boundary rejected")
	}
}
