package domain

import "testing"

func str(s string) *string { return &s }
func TestAddressDecoding(t *testing.T) {
	for _, v := range []struct {
		s  string
		ok bool
	}{{ExampleMint, true}, {"11111111111111111111111111111111", true}, {"11111111111111111111111111111111111", false}, {"00000000000000000000000000000000", false}, {"/../../secrets", false}, {"ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ", false}} {
		if got := ValidAddress(v.s); got != v.ok {
			t.Errorf("%s got %v", v.s, got)
		}
	}
}
func TestPrecisionAndMissingValues(t *testing.T) {
	r := Analyze(Report{Pools: []Pool{
		{Address: "thin", PriceUSD: str("0.000000000000000002"), LiquidityUSD: str("1")},
		{Address: "deep", PriceUSD: str("0.000000000000000001"), LiquidityUSD: str("9007199254740993")},
		{Address: "unknown", PriceUSD: nil, LiquidityUSD: nil},
	}})
	if r.ReferencePool != "deep" || *r.TotalLiquidity != "9007199254740994.000000" {
		t.Fatalf("precision or sort failure: %+v", r)
	}
	if *r.Pools[1].DeviationPct != "100.000000" || r.Pools[2].DeviationPct != nil {
		t.Fatal("incorrect price deviations")
	}
	if r.Pools[2].SharePct != nil {
		t.Fatal("missing liquidity became zero")
	}
}
func TestNoReferenceFromZeroLiquidity(t *testing.T) {
	r := Analyze(Report{Pools: []Pool{{PriceUSD: str("4"), LiquidityUSD: str("0")}}})
	if r.ReferencePrice != nil || r.MaxDeviationPct != nil {
		t.Fatal("zero-depth pool used as reference")
	}
}
func TestUntrustedDecimals(t *testing.T) {
	for _, s := range []string{"NaN", "-1", "1/2", "1e1000000"} {
		if Decimal(str(s)) != nil {
			t.Fatalf("accepted %s", s)
		}
	}
}
