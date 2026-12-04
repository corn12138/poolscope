package domain

import (
	"math/big"
	"sort"
)

func text(v *big.Rat, digits int) *string { s := v.FloatString(digits); return &s }
func percent(n, d *big.Rat) *big.Rat {
	return new(big.Rat).Mul(new(big.Rat).Quo(n, d), big.NewRat(100, 1))
}

// Analyze compares the same mint in each pool. Pool reserve is not token-only depth
// and the largest observed reserve is a reference, never an executable quote.
func Analyze(r Report) Report {
	r.Pools = append([]Pool{}, r.Pools...)
	r.Warnings = append([]string{}, r.Warnings...)
	sort.SliceStable(r.Pools, func(i, j int) bool {
		a, b := Decimal(r.Pools[i].LiquidityUSD), Decimal(r.Pools[j].LiquidityUSD)
		if a == nil {
			return false
		}
		if b == nil {
			return true
		}
		return a.Cmp(b) > 0
	})
	total := new(big.Rat)
	known := 0
	var reference *big.Rat
	for _, p := range r.Pools {
		l, price := Decimal(p.LiquidityUSD), Decimal(p.PriceUSD)
		if l != nil {
			total.Add(total, l)
			known++
		}
		if reference == nil && l != nil && l.Sign() > 0 && price != nil && price.Sign() > 0 {
			reference = price
			r.ReferencePool = p.Address
			r.ReferencePrice = p.PriceUSD
		}
	}
	if known > 0 {
		r.TotalLiquidity = text(total, 6)
	}
	maxDeviation := new(big.Rat)
	priced := 0
	for i := range r.Pools {
		p := &r.Pools[i]
		if l := Decimal(p.LiquidityUSD); l != nil && total.Sign() > 0 {
			p.SharePct = text(percent(l, total), 4)
			if r.TopSharePct == nil {
				r.TopSharePct = p.SharePct
			}
		}
		if price := Decimal(p.PriceUSD); reference != nil && price != nil && price.Sign() > 0 {
			d := percent(new(big.Rat).Sub(price, reference), reference)
			p.DeviationPct = text(d, 6)
			priced++
			d.Abs(d)
			if d.Cmp(maxDeviation) > 0 {
				maxDeviation.Set(d)
			}
		}
	}
	if priced > 1 {
		r.MaxDeviationPct = text(maxDeviation, 6)
	}
	if known < len(r.Pools) {
		r.Warnings = append(r.Warnings, "部分池子的流动性缺失，集中度仅基于已知值。")
	}
	if reference == nil && len(r.Pools) > 0 {
		r.Warnings = append(r.Warnings, "没有同时具备有效价格和流动性的基准池，暂不计算价格偏差。")
	}
	return r
}
