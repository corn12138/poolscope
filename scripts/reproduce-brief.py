#!/usr/bin/env python3
"""Independently recompute a PoolScope brief from its unsigned JSON export."""
import json
import sys
from decimal import Decimal, localcontext, ROUND_HALF_UP
from pathlib import Path


def nonnegative(value):
    if not isinstance(value, str) or len(value) > 110:
        return None
    # Restrict to the export's decimal grammar; reject NaN and exponents.
    parts = value.split('.')
    if len(parts) > 2 or not all(p and p.isascii() and p.isdigit() for p in parts):
        return None
    return Decimal(value)


def main():
    if len(sys.argv) != 2:
        raise ValueError('Usage: python3 scripts/reproduce-brief.py <snapshot.json>')
    path = Path(sys.argv[1])
    if path.stat().st_size > 1024 * 1024:
        raise ValueError('Snapshot exceeds 1 MiB')
    report = json.loads(path.read_text())
    if report.get('cacheState') == 'demo':
        raise ValueError('Synthetic samples are not real research evidence')
    if report.get('network', 'solana-mainnet') != 'solana-mainnet':
        raise ValueError('Unsupported network')
    pools = report['pools']
    if not isinstance(pools, list) or len(pools) > 20:
        raise ValueError('Expected at most 20 pools')
    if len({p['address'] for p in pools}) != len(pools):
        raise ValueError('Duplicate pool addresses')
    liquid = [(p, nonnegative(p.get('liquidityUsd'))) for p in pools]
    liquid = [(p, v) for p, v in liquid if v is not None]
    prices = [(p, nonnegative(p.get('priceUsd'))) for p in pools]
    prices = [(p, v) for p, v in prices if v is not None and v > 0]
    # 110 input digits plus sums/products fit well inside this independent
    # Decimal budget; the UI uses a different implementation (BigInt units).
    with localcontext() as ctx:
        ctx.prec = 256
        total = sum((v for _, v in liquid), Decimal(0))
        liquid.sort(key=lambda x: (-x[1], x[0]['address']))
        largest = liquid[0] if liquid else None
        remaining = total - largest[1] if largest and total > 0 else None
        values = sorted(v for _, v in prices)
        mid = len(values) // 2
        median = (values[mid] if len(values) % 2 else
                  (values[mid-1] + values[mid]) / 2) if values else None
        screened = [p['address'] for p, v in prices
                    if abs(v - median) * 100 > median * 10] if len(values) >= 2 else []
        result = {
            'mint': report['mint'], 'fetchedAt': report['fetchedAt'],
            'source': report['source'], 'cacheState': report['cacheState'],
            'sampleCount': len(pools), 'liquidityKnown': len(liquid),
            'priceKnown': len(prices),
            'totalLiquidity': str(total) if liquid else None,
            'largestPool': largest[0]['address'] if largest else None,
            'remainingLiquidity': str(remaining) if remaining is not None else None,
            'remainingPct': str((remaining / total * 100).quantize(
                Decimal('0.0001'), rounding=ROUND_HALF_UP)) if remaining is not None else None,
            'medianPrice': str(median) if median is not None else None,
            'comparable': len(values) >= 2, 'screenedPoolAddresses': screened,
            'interpretation': 'First-page observations only; not executable prices or verified reserves.',
        }
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError, TypeError, OSError) as exc:
        print(f'Cannot reproduce snapshot: {exc}', file=sys.stderr)
        sys.exit(1)
