package provider

import (
	"encoding/json"
	"poolscope/internal/domain"
	"unicode/utf8"
)

type relationship struct {
	Data struct {
		ID string `json:"id"`
	} `json:"data"`
}
type attributes struct {
	Address    string  `json:"address"`
	Name       string  `json:"name"`
	Symbol     string  `json:"symbol"`
	BasePrice  *string `json:"base_token_price_usd"`
	QuotePrice *string `json:"quote_token_price_usd"`
	Reserve    *string `json:"reserve_in_usd"`
	Volume     struct {
		H24 *string `json:"h24"`
	} `json:"volume_usd"`
}
type resource struct {
	ID            string                  `json:"id"`
	Attributes    attributes              `json:"attributes"`
	Relationships map[string]relationship `json:"relationships"`
}
type envelope struct {
	Data     json.RawMessage `json:"data"`
	Included []resource      `json:"included"`
}

func normalize(body []byte, mint string) (domain.Report, error) {
	r := domain.Report{Mint: mint, Name: "Solana token", Symbol: "TOKEN", Pools: []domain.Pool{}, Warnings: []string{}, SampleLimit: 20}
	var e envelope
	if json.Unmarshal(body, &e) != nil || len(e.Data) == 0 || string(e.Data) == "null" {
		return r, invalidData()
	}
	var records []resource
	if json.Unmarshal(e.Data, &records) != nil || len(records) > 20 {
		return r, invalidData()
	}
	for _, v := range e.Included {
		if v.ID == "solana_"+mint {
			if !boundedText(v.Attributes.Name, 300) || !boundedText(v.Attributes.Symbol, 100) {
				return r, invalidData()
			}
			r.Name = v.Attributes.Name
			r.Symbol = v.Attributes.Symbol
		}
	}
	seen := map[string]bool{}
	for _, v := range records {
		a := v.Attributes
		if !domain.ValidAddress(a.Address) || seen[a.Address] {
			continue
		}
		var price *string
		// The searched mint can be the quote token: token_price_usd is ambiguous
		// across API variants, so select a side by its exact relationship identity.
		switch "solana_" + mint {
		case v.Relationships["base_token"].Data.ID:
			price = a.BasePrice
		case v.Relationships["quote_token"].Data.ID:
			price = a.QuotePrice
		default:
			continue
		}
		// Bound display metadata before it enters shared storage or client exports.
		if !boundedText(a.Name, 300) || !boundedText(v.Relationships["dex"].Data.ID, 100) {
			return r, invalidData()
		}
		seen[a.Address] = true
		r.Pools = append(r.Pools, domain.Pool{Address: a.Address, Name: a.Name, Dex: v.Relationships["dex"].Data.ID, PriceUSD: domain.DecimalString(price), LiquidityUSD: domain.DecimalString(a.Reserve), Volume24hUSD: domain.DecimalString(a.Volume.H24)})
	}
	if len(records) > 0 && len(r.Pools) == 0 {
		return r, invalidData()
	}
	if len(r.Pools) < len(records) {
		r.Warnings = append(r.Warnings, "上游包含不匹配或重复池子，已排除。")
	}
	return r, nil
}

func invalidData() error {
	return domain.NewError("UPSTREAM_SCHEMA", "数据源返回了无法可靠解释的数据，请稍后重试。", 502)
}

func boundedText(value string, maxUnits int) bool {
	// JavaScript schema limits count UTF-16 code units; astral symbols use two.
	units := 0
	for _, r := range value {
		units++
		if r > 0xffff {
			units++
		}
		if units > maxUnits {
			return false
		}
	}
	return utf8.ValidString(value)
}
