# PoolScope research brief: PYUSD

POINT-IN-TIME SNAPSHOT — not a live executable quote

- Mint: 2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo
- Network: Solana mainnet
- Retrieved at: 2026-12-06T01:17:22.182477371Z
- Exported at: 2026-12-06T01:17:24.474Z
- Cache state: live
- Coverage: first page only, 20 of up to 20 indexed pools; not the whole market.
- Source: [Powered by CoinGecko API](https://www.coingecko.com/en/api/)

## 1. Dependence on the largest observed pool

Known nonnegative liquidity: 19/20 pools.

Excluding the largest pool leaves 42.7226% of known sample liquidity (USD 12137969.0328 of USD 28411147.3163). The excluded pool contributes 57.2774%.
Evidence: PYUSD / USDC; address 9tXiuRRw7kbejLhZXtxDxYs2REe43uH2e7k1kocgdM9B; reported liquidity USD 16273178.2835.
This removes one observation, not an executed withdrawal, stress test, or estimate of tradeable depth. Missing liquidity is excluded, not imputed as zero.

## 2. Agreement among observed prices

Positive prices: 20/20. Unweighted median: USD 0.9999569429.
0/20 prices differ strictly more than 10% from this median.
Method: abs(price - median) / median > 10%. The threshold is a disclosed screening choice, not a safety standard. The median is not a fair value or oracle. Equal weighting lets thin pools affect it. Agreement within one indexer is not independent-source confirmation.

## 3. Independent mint evidence and limits

RPC status: verified; requested commitment: finalized; slot: 477992952; checked at: 2026-12-06T01:17:21.688314654Z.
Mint base-structure verification does not attest pool reserves, asset safety, or price correctness. Token-2022 extensions are not audited. Indexer prices may be asynchronous. Fees, slippage and routing are not modelled; price differences are not executable profits.

## Reproduction data

All values below are the original decimal strings. Ratios use integer arithmetic and round only the final percentage to four decimals. The median retains its exact midpoint. No LLM-generated market claims or extra network calls are used.

| Pool address | Name | DEX | Target token USD | Pool liquidity USD | 24h volume USD |
| --- | --- | --- | --- | --- | --- |
| 9tXiuRRw7kbejLhZXtxDxYs2REe43uH2e7k1kocgdM9B | PYUSD / USDC | orca | 1.0015881507 | 16273178.2835 | 9113654.2319256 |
| 9R9nmGDRdLLwWjc9raRjaRoZZNXiXQBEPGFRj6SfSkPQ | PYUSD / PRIME | orca | 0.9992142925 | 9732533.661 | 3527792.79013709 |
| FXPopoKVLHeXonysHMEonZZJ4nsUdFqr4RpFuAvLUvFB | USDe / PYUSD | orca | 0.99803170443792193773497645218559946705539983 | 2190252.601 | 1236123.3556227 |
| B3ojKKgbKpY6FVwCU37JWP21HJdZ67m9AmBqXST5VUs9 | PYUSD / DAI | orca | 0.999905337 | 117595.9978 | 0.1192884526 |
| E1m2emUUjz3AQEVKfwzohFqyxyJeXDG2ybimsuhNQnmx | PYUSD / USDT | raydium\-clmm | 1.0000085488 | 28974.949 | 73488.4702521093 |
| 9Vh6fqJjDkqSTZ8bDXseVxGb2yQEMkEhhtte2anQCHSf | PYUSD / SOL | orca | 0.9974433918 | 27760.3731 | 6448.766187832 |
| H6fxtvWLFYSJ66mPJqoz7cg6tk32Pcgc9vXrywu4LEWk | PYUSD / USDC | raydium\-clmm | 0.9997646502 | 9759.447 | 13464.877317704 |
| 4wRT4yYS3k5yysMuABGvNp3Kg5R43c3dxLPv8fvEn29N | PYUSD / Fartcoin | raydium\-clmm | 0.9980270041 | 8487.7946 | 1545.9949652415 |
| AJZFPpLZRXAFHDRUy6nPHnFom6RxhW3jJ797femR6mS8 | PYUSD / USDC | meteora | 1.0020396384 | 7498.2421 | 2581.1101906043 |
| JDELdNKDVFQqAodu79QcgnYbZJA8H3HXKxLQ7MzxByZb | KMNO / PYUSD | orca | 1.0040265950643880683553709004 | 4817.7565 | 9.7481409362 |
| EYMwW3Y7k37G9e3Hfks7KCFv8r5Sict7fBCYLz3vvusQ | PYUSD / JitoSOL | orca | 0.996649721 | 3425.1107 | 1.2250762652 |
| ECod6BDYQ5YmjXGPTr3uRXWRtvdPhC9kctwJavywbEMP | PYUSD / SPX | raydium\-clmm | 0.9985678606 | 3337.0335 | 324.1087510811 |
| 6Wfzz7Xczn4pciH4LnvF79r34htiWpTXNPCFz4jWZpi3 | PYUSD / SOL | orca | 1.0019457869 | 1131.1998 | 160.0958756645 |
| 6dxiAg9cfJvvY8NWhzZwaqHJDyjj5TFsCN9AZgawkzzi | PYUSD / fPHX | raydium | 1.0092326272 | 866.8109 | 107.8419404599 |
| 39GrsozbzM9Sg1U7EDnEtQ69fsVF3pmVtmV2DGDAQQJ5 | PYUSD / USDT | orca | 0.9954253223 | 649.9288 | 421.4595101114 |
| DKxWaBAJw6rD2NZjYSzG3f4S5wBRm1rbPPNDxPiP2R8P | PYUSD / PbP | raydium | 1.0066262718 | 530.318 | 196.1864709359 |
| 75UU1q9ou5F9ur668ZivAq5XqzXETsodsqKQty1PtcU5 | PYUSD / LEGIT | orca | 1.0041783343 | 230.6828 | 9.0946482632 |
| DP1xrkTqpyKQPT6Wy3rcoiRcyjdh99t5jq1owKqksXLC | sUSD / PYUSD | orca | 1.00221683769091472775270545064250275163965845 | 67.4211 | 14.0102572933 |
| HCQfBPfMhczUcaVjWcawmfpsiGaLbqcqp797y88BuK3b | PYUSD / XSGD | orca | 1.0019722994 | 49.7051 | 127.9790254502 |
| GVJfHJsvrsWZmVj2JVQ3KyY1n7azyi8Z2FdBPxucUe58 | PYUSD / USDC | manifest | 0.9961048284 | unknown | 7106243.32297128 |

Source pool pages (not authenticity attestations):

- [9tXiuRRw7kbejLhZXtxDxYs2REe43uH2e7k1kocgdM9B](https://www.geckoterminal.com/solana/pools/9tXiuRRw7kbejLhZXtxDxYs2REe43uH2e7k1kocgdM9B)
- [9R9nmGDRdLLwWjc9raRjaRoZZNXiXQBEPGFRj6SfSkPQ](https://www.geckoterminal.com/solana/pools/9R9nmGDRdLLwWjc9raRjaRoZZNXiXQBEPGFRj6SfSkPQ)
- [FXPopoKVLHeXonysHMEonZZJ4nsUdFqr4RpFuAvLUvFB](https://www.geckoterminal.com/solana/pools/FXPopoKVLHeXonysHMEonZZJ4nsUdFqr4RpFuAvLUvFB)
- [B3ojKKgbKpY6FVwCU37JWP21HJdZ67m9AmBqXST5VUs9](https://www.geckoterminal.com/solana/pools/B3ojKKgbKpY6FVwCU37JWP21HJdZ67m9AmBqXST5VUs9)
- [E1m2emUUjz3AQEVKfwzohFqyxyJeXDG2ybimsuhNQnmx](https://www.geckoterminal.com/solana/pools/E1m2emUUjz3AQEVKfwzohFqyxyJeXDG2ybimsuhNQnmx)
- [9Vh6fqJjDkqSTZ8bDXseVxGb2yQEMkEhhtte2anQCHSf](https://www.geckoterminal.com/solana/pools/9Vh6fqJjDkqSTZ8bDXseVxGb2yQEMkEhhtte2anQCHSf)
- [H6fxtvWLFYSJ66mPJqoz7cg6tk32Pcgc9vXrywu4LEWk](https://www.geckoterminal.com/solana/pools/H6fxtvWLFYSJ66mPJqoz7cg6tk32Pcgc9vXrywu4LEWk)
- [4wRT4yYS3k5yysMuABGvNp3Kg5R43c3dxLPv8fvEn29N](https://www.geckoterminal.com/solana/pools/4wRT4yYS3k5yysMuABGvNp3Kg5R43c3dxLPv8fvEn29N)
- [AJZFPpLZRXAFHDRUy6nPHnFom6RxhW3jJ797femR6mS8](https://www.geckoterminal.com/solana/pools/AJZFPpLZRXAFHDRUy6nPHnFom6RxhW3jJ797femR6mS8)
- [JDELdNKDVFQqAodu79QcgnYbZJA8H3HXKxLQ7MzxByZb](https://www.geckoterminal.com/solana/pools/JDELdNKDVFQqAodu79QcgnYbZJA8H3HXKxLQ7MzxByZb)
- [EYMwW3Y7k37G9e3Hfks7KCFv8r5Sict7fBCYLz3vvusQ](https://www.geckoterminal.com/solana/pools/EYMwW3Y7k37G9e3Hfks7KCFv8r5Sict7fBCYLz3vvusQ)
- [ECod6BDYQ5YmjXGPTr3uRXWRtvdPhC9kctwJavywbEMP](https://www.geckoterminal.com/solana/pools/ECod6BDYQ5YmjXGPTr3uRXWRtvdPhC9kctwJavywbEMP)
- [6Wfzz7Xczn4pciH4LnvF79r34htiWpTXNPCFz4jWZpi3](https://www.geckoterminal.com/solana/pools/6Wfzz7Xczn4pciH4LnvF79r34htiWpTXNPCFz4jWZpi3)
- [6dxiAg9cfJvvY8NWhzZwaqHJDyjj5TFsCN9AZgawkzzi](https://www.geckoterminal.com/solana/pools/6dxiAg9cfJvvY8NWhzZwaqHJDyjj5TFsCN9AZgawkzzi)
- [39GrsozbzM9Sg1U7EDnEtQ69fsVF3pmVtmV2DGDAQQJ5](https://www.geckoterminal.com/solana/pools/39GrsozbzM9Sg1U7EDnEtQ69fsVF3pmVtmV2DGDAQQJ5)
- [DKxWaBAJw6rD2NZjYSzG3f4S5wBRm1rbPPNDxPiP2R8P](https://www.geckoterminal.com/solana/pools/DKxWaBAJw6rD2NZjYSzG3f4S5wBRm1rbPPNDxPiP2R8P)
- [75UU1q9ou5F9ur668ZivAq5XqzXETsodsqKQty1PtcU5](https://www.geckoterminal.com/solana/pools/75UU1q9ou5F9ur668ZivAq5XqzXETsodsqKQty1PtcU5)
- [DP1xrkTqpyKQPT6Wy3rcoiRcyjdh99t5jq1owKqksXLC](https://www.geckoterminal.com/solana/pools/DP1xrkTqpyKQPT6Wy3rcoiRcyjdh99t5jq1owKqksXLC)
- [HCQfBPfMhczUcaVjWcawmfpsiGaLbqcqp797y88BuK3b](https://www.geckoterminal.com/solana/pools/HCQfBPfMhczUcaVjWcawmfpsiGaLbqcqp797y88BuK3b)
- [GVJfHJsvrsWZmVj2JVQ3KyY1n7azyi8Z2FdBPxucUe58](https://www.geckoterminal.com/solana/pools/GVJfHJsvrsWZmVj2JVQ3KyY1n7azyi8Z2FdBPxucUe58)

## Snapshot warnings

- 部分池子的流动性缺失，集中度仅基于已知值。

This exported document is editable and unsigned. Keep the matching JSON export for independent recalculation; it is not a cryptographic proof or investment recommendation.
