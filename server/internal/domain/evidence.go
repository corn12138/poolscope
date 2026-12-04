package domain

import "time"

// Evidence describes an RPC account observation, not a token safety verdict.
// Authority nil means revoked only after Status is verified; otherwise unknown.
type MintEvidence struct {
	Status          string    `json:"status"`
	Reason          string    `json:"reason"`
	Network         string    `json:"network"`
	GenesisHash     string    `json:"genesisHash"`
	Commitment      string    `json:"commitment"`
	Slot            *uint64   `json:"slot"`
	CheckedAt       time.Time `json:"checkedAt"`
	Owner           string    `json:"owner"`
	Program         string    `json:"program"`
	Decimals        *uint8    `json:"decimals"`
	SupplyRaw       *string   `json:"supplyRaw"`
	MintAuthority   *string   `json:"mintAuthority"`
	FreezeAuthority *string   `json:"freezeAuthority"`
	Extensions      []string  `json:"extensions"`
}
