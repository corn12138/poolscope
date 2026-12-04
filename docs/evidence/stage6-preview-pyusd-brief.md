# PoolScope research brief: PYUSD

POINT-IN-TIME SNAPSHOT — not a live executable quote

- Mint: 2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo
- Network: Solana mainnet
- Retrieved at: 2026-12-04T08:29:42.123521103Z
- Exported at: 2026-12-04T08:29:44.137Z
- Cache state: live
- Coverage: first page only, 20 of up to 20 indexed pools; not the whole market.
- Source: [Powered by CoinGecko API](https://www.coingecko.com/en/api/)

## 1. Dependence on the largest observed pool

Known nonnegative liquidity: 19/20 pools.

Excluding the largest pool leaves 47.9109% of known sample liquidity (USD 16446176.9397 of USD 34326556.7385). The excluded pool contributes 52.0891%.
Evidence: PYUSD / USDC; address 9tXiuRRw7kbejLhZXtxDxYs2REe43uH2e7k1kocgdM9B; reported liquidity USD 17880379.7988.
This removes one observation, not an executed withdrawal, stress test, or estimate of tradeable depth. Missing liquidity is excluded, not imputed as zero.

## 2. Agreement among observed prices

Positive prices: 20/20. Unweighted median: USD 1.00162744075.
0/20 prices differ strictly more than 10% from this median.
Method: abs(price - median) / median > 10%. The threshold is a disclosed screening choice, not a safety standard. The median is not a fair value or oracle. Equal weighting lets thin pools affect it. Agreement within one indexer is not independent-source confirmation.

## 3. Independent mint evidence and limits

RPC status: verified; requested commitment: finalized; slot: 477307018; checked at: 2026-12-04T08:29:41.685416262Z.
Mint base-structure verification does not attest pool reserves, asset safety, or price correctness. Token-2022 extensions are not audited. Indexer prices may be asynchronous. Fees, slippage and routing are not modelled; price differences are not executable profits.

## Reproduction data

All values below are the original decimal strings. Ratios use integer arithmetic and round only the final percentage to four decimals. The median retains its exact midpoint. No LLM-generated market claims or extra network calls are used.

| Pool address | Name | DEX | Target token USD | Pool liquidity USD | 24h volume USD |
| --- | --- | --- | --- | --- | --- |
| 9tXiuRRw7kbejLhZXtxDxYs2REe43uH2e7k1kocgdM9B | PYUSD / USDC | orca | 1.0022949712 | 17880379.7988 | 18589222.5445685 |
| 9R9nmGDRdLLwWjc9raRjaRoZZNXiXQBEPGFRj6SfSkPQ | PYUSD / PRIME | orca | 1.0006690009 | 9650019.3808 | 11296117.6344712 |
| 8EFhHk1PcRsLdhqj38qL1pJ8cfrB2W2uoYUZMkdFJiCw | LAN / PYUSD | orca | 1.00440558767677437386912596245 | 4423096.8301 | 0.03963148008 |
| FXPopoKVLHeXonysHMEonZZJ4nsUdFqr4RpFuAvLUvFB | USDe / PYUSD | orca | 1.00170764366333208154106200940488226281497995 | 2156460.6844 | 757412.175806488 |
| B3ojKKgbKpY6FVwCU37JWP21HJdZ67m9AmBqXST5VUs9 | PYUSD / DAI | orca | 1.001747161 | 111520.3475 | 0.06761395812 |
| 9Vh6fqJjDkqSTZ8bDXseVxGb2yQEMkEhhtte2anQCHSf | PYUSD / SOL | orca | 1.0018172309 | 31992.5422 | 22316.4846541793 |
| E1m2emUUjz3AQEVKfwzohFqyxyJeXDG2ybimsuhNQnmx | PYUSD / USDT | raydium\-clmm | 1.002140346 | 28686.943 | 46058.7168391255 |
| 4wRT4yYS3k5yysMuABGvNp3Kg5R43c3dxLPv8fvEn29N | PYUSD / Fartcoin | raydium\-clmm | 1.001158569 | 9876.5791 | 957.0948045206 |
| H6fxtvWLFYSJ66mPJqoz7cg6tk32Pcgc9vXrywu4LEWk | PYUSD / USDC | raydium\-clmm | 1.0029550379 | 9759.8013 | 26748.9658345163 |
| AJZFPpLZRXAFHDRUy6nPHnFom6RxhW3jJ797femR6mS8 | PYUSD / USDC | meteora | 1.0015162527 | 7489.2668 | 7266.7936471574 |
| JDELdNKDVFQqAodu79QcgnYbZJA8H3HXKxLQ7MzxByZb | KMNO / PYUSD | orca | 1.0022949712182410959488286190090796671078961 | 5202.625 | 7.2555761482 |
| EYMwW3Y7k37G9e3Hfks7KCFv8r5Sict7fBCYLz3vvusQ | PYUSD / JitoSOL | orca | 0.9961966555 | 3903.7424 | 1.2337437865 |
| ECod6BDYQ5YmjXGPTr3uRXWRtvdPhC9kctwJavywbEMP | PYUSD / SPX | raydium\-clmm | 1.0021312425 | 3531.0497 | 235.5065767515 |
| 6Wfzz7Xczn4pciH4LnvF79r34htiWpTXNPCFz4jWZpi3 | PYUSD / SOL | orca | 0.9980604509 | 1244.5771 | 121.0915361364 |
| 93LFgDE4gPfrUfuhnEYkhX7Fc5vcus7SKeMyj2TsSU4n | PYUSD / Y1 | raydium\-clmm | 1.001158569 | 1241.4804 | 370.0048370437 |
| 6dxiAg9cfJvvY8NWhzZwaqHJDyjj5TFsCN9AZgawkzzi | PYUSD / fPHX | raydium | 1.0008982387 | 908.1442 | 67.776358878 |
| 39GrsozbzM9Sg1U7EDnEtQ69fsVF3pmVtmV2DGDAQQJ5 | PYUSD / USDT | orca | 0.999594205 | 643.7782 | 534.8734717558 |
| DKxWaBAJw6rD2NZjYSzG3f4S5wBRm1rbPPNDxPiP2R8P | PYUSD / PbP | raydium | 1.0015892119 | 550.5557 | 80.5868115373 |
| HCQfBPfMhczUcaVjWcawmfpsiGaLbqcqp797y88BuK3b | PYUSD / XSGD | orca | 1.0016656696 | 48.6118 | 84.2662858849 |
| GVJfHJsvrsWZmVj2JVQ3KyY1n7azyi8Z2FdBPxucUe58 | PYUSD / USDC | manifest | 0.9992893604 | unknown | 11203607.8546655 |

Source pool pages (not authenticity attestations):

- [9tXiuRRw7kbejLhZXtxDxYs2REe43uH2e7k1kocgdM9B](https://www.geckoterminal.com/solana/pools/9tXiuRRw7kbejLhZXtxDxYs2REe43uH2e7k1kocgdM9B)
- [9R9nmGDRdLLwWjc9raRjaRoZZNXiXQBEPGFRj6SfSkPQ](https://www.geckoterminal.com/solana/pools/9R9nmGDRdLLwWjc9raRjaRoZZNXiXQBEPGFRj6SfSkPQ)
- [8EFhHk1PcRsLdhqj38qL1pJ8cfrB2W2uoYUZMkdFJiCw](https://www.geckoterminal.com/solana/pools/8EFhHk1PcRsLdhqj38qL1pJ8cfrB2W2uoYUZMkdFJiCw)
- [FXPopoKVLHeXonysHMEonZZJ4nsUdFqr4RpFuAvLUvFB](https://www.geckoterminal.com/solana/pools/FXPopoKVLHeXonysHMEonZZJ4nsUdFqr4RpFuAvLUvFB)
- [B3ojKKgbKpY6FVwCU37JWP21HJdZ67m9AmBqXST5VUs9](https://www.geckoterminal.com/solana/pools/B3ojKKgbKpY6FVwCU37JWP21HJdZ67m9AmBqXST5VUs9)
- [9Vh6fqJjDkqSTZ8bDXseVxGb2yQEMkEhhtte2anQCHSf](https://www.geckoterminal.com/solana/pools/9Vh6fqJjDkqSTZ8bDXseVxGb2yQEMkEhhtte2anQCHSf)
- [E1m2emUUjz3AQEVKfwzohFqyxyJeXDG2ybimsuhNQnmx](https://www.geckoterminal.com/solana/pools/E1m2emUUjz3AQEVKfwzohFqyxyJeXDG2ybimsuhNQnmx)
- [4wRT4yYS3k5yysMuABGvNp3Kg5R43c3dxLPv8fvEn29N](https://www.geckoterminal.com/solana/pools/4wRT4yYS3k5yysMuABGvNp3Kg5R43c3dxLPv8fvEn29N)
- [H6fxtvWLFYSJ66mPJqoz7cg6tk32Pcgc9vXrywu4LEWk](https://www.geckoterminal.com/solana/pools/H6fxtvWLFYSJ66mPJqoz7cg6tk32Pcgc9vXrywu4LEWk)
- [AJZFPpLZRXAFHDRUy6nPHnFom6RxhW3jJ797femR6mS8](https://www.geckoterminal.com/solana/pools/AJZFPpLZRXAFHDRUy6nPHnFom6RxhW3jJ797femR6mS8)
- [JDELdNKDVFQqAodu79QcgnYbZJA8H3HXKxLQ7MzxByZb](https://www.geckoterminal.com/solana/pools/JDELdNKDVFQqAodu79QcgnYbZJA8H3HXKxLQ7MzxByZb)
- [EYMwW3Y7k37G9e3Hfks7KCFv8r5Sict7fBCYLz3vvusQ](https://www.geckoterminal.com/solana/pools/EYMwW3Y7k37G9e3Hfks7KCFv8r5Sict7fBCYLz3vvusQ)
- [ECod6BDYQ5YmjXGPTr3uRXWRtvdPhC9kctwJavywbEMP](https://www.geckoterminal.com/solana/pools/ECod6BDYQ5YmjXGPTr3uRXWRtvdPhC9kctwJavywbEMP)
- [6Wfzz7Xczn4pciH4LnvF79r34htiWpTXNPCFz4jWZpi3](https://www.geckoterminal.com/solana/pools/6Wfzz7Xczn4pciH4LnvF79r34htiWpTXNPCFz4jWZpi3)
- [93LFgDE4gPfrUfuhnEYkhX7Fc5vcus7SKeMyj2TsSU4n](https://www.geckoterminal.com/solana/pools/93LFgDE4gPfrUfuhnEYkhX7Fc5vcus7SKeMyj2TsSU4n)
- [6dxiAg9cfJvvY8NWhzZwaqHJDyjj5TFsCN9AZgawkzzi](https://www.geckoterminal.com/solana/pools/6dxiAg9cfJvvY8NWhzZwaqHJDyjj5TFsCN9AZgawkzzi)
- [39GrsozbzM9Sg1U7EDnEtQ69fsVF3pmVtmV2DGDAQQJ5](https://www.geckoterminal.com/solana/pools/39GrsozbzM9Sg1U7EDnEtQ69fsVF3pmVtmV2DGDAQQJ5)
- [DKxWaBAJw6rD2NZjYSzG3f4S5wBRm1rbPPNDxPiP2R8P](https://www.geckoterminal.com/solana/pools/DKxWaBAJw6rD2NZjYSzG3f4S5wBRm1rbPPNDxPiP2R8P)
- [HCQfBPfMhczUcaVjWcawmfpsiGaLbqcqp797y88BuK3b](https://www.geckoterminal.com/solana/pools/HCQfBPfMhczUcaVjWcawmfpsiGaLbqcqp797y88BuK3b)
- [GVJfHJsvrsWZmVj2JVQ3KyY1n7azyi8Z2FdBPxucUe58](https://www.geckoterminal.com/solana/pools/GVJfHJsvrsWZmVj2JVQ3KyY1n7azyi8Z2FdBPxucUe58)

## Snapshot warnings

- 部分池子的流动性缺失，集中度仅基于已知值。

This exported document is editable and unsigned. Keep the matching JSON export for independent recalculation; it is not a cryptographic proof or investment recommendation.
