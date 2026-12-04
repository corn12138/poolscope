package domain

import (
	"math/big"
	"regexp"
	"strings"
	"time"
)

const ExampleMint = "So11111111111111111111111111111111111111112"

type Pool struct {
	Address      string  `json:"address"`
	Name         string  `json:"name"`
	Dex          string  `json:"dex"`
	PriceUSD     *string `json:"priceUsd"`
	LiquidityUSD *string `json:"liquidityUsd"`
	Volume24hUSD *string `json:"volume24hUsd"`
	DeviationPct *string `json:"deviationPct"`
	SharePct     *string `json:"sharePct"`
}

type Report struct {
	Mint            string        `json:"mint"`
	Symbol          string        `json:"symbol"`
	Name            string        `json:"name"`
	Pools           []Pool        `json:"pools"`
	Source          string        `json:"source"`
	SourceURL       string        `json:"sourceUrl"`
	FetchedAt       time.Time     `json:"fetchedAt"`
	CacheState      string        `json:"cacheState"`
	ReferencePool   string        `json:"referencePool"`
	ReferencePrice  *string       `json:"referencePrice"`
	TotalLiquidity  *string       `json:"totalLiquidity"`
	TopSharePct     *string       `json:"topSharePct"`
	MaxDeviationPct *string       `json:"maxDeviationPct"`
	Warnings        []string      `json:"warnings"`
	SampleLimit     int           `json:"sampleLimit"`
	MintEvidence    *MintEvidence `json:"mintEvidence"`
}

type Error struct {
	Code    string
	Message string
	Status  int
}

func (e *Error) Error() string                        { return e.Message }
func NewError(code, message string, status int) error { return &Error{code, message, status} }

func ValidAddress(s string) bool {
	if len(s) < 32 || len(s) > 44 {
		return false
	}
	const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
	n := new(big.Int)
	for _, c := range s {
		d := strings.IndexRune(alphabet, c)
		if d < 0 {
			return false
		}
		n.Mul(n, big.NewInt(58))
		n.Add(n, big.NewInt(int64(d)))
	}
	leading := len(s) - len(strings.TrimLeft(s, "1"))
	return leading+len(n.Bytes()) == 32
}

var decimalPattern = regexp.MustCompile(`^[0-9]+(?:\.[0-9]+)?$`)

// Bound upstream decimals before big-number work; null remains unknown rather than zero.
func Decimal(s *string) *big.Rat {
	if s == nil || len(*s) > 100 || !decimalPattern.MatchString(*s) {
		return nil
	}
	v, ok := new(big.Rat).SetString(*s)
	if !ok {
		return nil
	}
	return v
}

func DecimalString(s *string) *string {
	if Decimal(s) == nil {
		return nil
	}
	v := *s
	return &v
}
