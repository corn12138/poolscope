# PoolScope research brief: PYUSD

POINT-IN-TIME SNAPSHOT — not a live executable quote

- Mint: 2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo
- Network: Solana mainnet
- Retrieved at: 2026-12-04T11:10:01.86303626Z
- Exported at: 2026-12-04T11:11:03.361Z
- Cache state: live
- Coverage: first page only, 20 of up to 20 indexed pools; not the whole market.
- Source: [Powered by CoinGecko API](https://www.coingecko.com/en/api/)

## 1. Dependence on the largest observed pool

Known nonnegative liquidity: 19/20 pools.

Excluding the largest pool leaves 47.8603% of known sample liquidity (USD 16437267.864 of USD 34344264.4401). The excluded pool contributes 52.1397%.
Evidence: PYUSD / USDC; address 9tXiuRRw7kbejLhZXtxDxYs2REe43uH2e7k1kocgdM9B; reported liquidity USD 17906996.5761.
This removes one observation, not an executed withdrawal, stress test, or estimate of tradeable depth. Missing liquidity is excluded, not imputed as zero.

## 2. Agreement among observed prices

Positive prices: 20/20. Unweighted median: USD 0.99964305385.
0/20 prices differ strictly more than 10% from this median.
Method: abs(price - median) / median > 10%. The threshold is a disclosed screening choice, not a safety standard. The median is not a fair value or oracle. Equal weighting lets thin pools affect it. Agreement within one indexer is not independent-source confirmation.

## 3. Independent mint evidence and limits

RPC status: verified; requested commitment: finalized; slot: 477351963; checked at: 2026-12-04T11:10:01.56848401Z.
Mint base-structure verification does not attest pool reserves, asset safety, or price correctness. Token-2022 extensions are not audited. Indexer prices may be asynchronous. Fees, slippage and routing are not modelled; price differences are not executable profits.

## Reproduction data

All values below are the original decimal strings. Ratios use integer arithmetic and round only the final percentage to four decimals. The median retains its exact midpoint. No LLM-generated market claims or extra network calls are used.

| Pool address | Name | DEX | Target token USD | Pool liquidity USD | 24h volume USD |
| --- | --- | --- | --- | --- | --- |
| 9tXiuRRw7kbejLhZXtxDxYs2REe43uH2e7k1kocgdM9B | PYUSD / USDC | orca | 0.9986932582 | 17906996.5761 | 18187668.0275296 |
| 9R9nmGDRdLLwWjc9raRjaRoZZNXiXQBEPGFRj6SfSkPQ | PYUSD / PRIME | orca | 0.9978274883 | 9626381.0535 | 11153666.8879782 |
| 8EFhHk1PcRsLdhqj38qL1pJ8cfrB2W2uoYUZMkdFJiCw | LAN / PYUSD | orca | 1.00440558767677437386912596245 | 4444830.6225 | 0.02595484479 |
| FXPopoKVLHeXonysHMEonZZJ4nsUdFqr4RpFuAvLUvFB | USDe / PYUSD | orca | 1.0014807774992461412627561068004564120631838 | 2148553.5463 | 738867.508171245 |
| B3ojKKgbKpY6FVwCU37JWP21HJdZ67m9AmBqXST5VUs9 | PYUSD / DAI | orca | 1.001747161 | 112120.2933 | 0.04684823099 |
| 9Vh6fqJjDkqSTZ8bDXseVxGb2yQEMkEhhtte2anQCHSf | PYUSD / SOL | orca | 1.0012268171 | 32296.5851 | 22972.3774467524 |
| E1m2emUUjz3AQEVKfwzohFqyxyJeXDG2ybimsuhNQnmx | PYUSD / USDT | raydium\-clmm | 1.0024581033 | 28753.6706 | 76676.7948074459 |
| 4wRT4yYS3k5yysMuABGvNp3Kg5R43c3dxLPv8fvEn29N | PYUSD / Fartcoin | raydium\-clmm | 0.9995687616 | 9892.4427 | 898.6743948359 |
| H6fxtvWLFYSJ66mPJqoz7cg6tk32Pcgc9vXrywu4LEWk | PYUSD / USDC | raydium\-clmm | 0.9986865057 | 9746.6369 | 25832.1909316524 |
| AJZFPpLZRXAFHDRUy6nPHnFom6RxhW3jJ797femR6mS8 | PYUSD / USDC | meteora | 1.0013947688 | 7368.3016 | 7542.4729551758 |
| JDELdNKDVFQqAodu79QcgnYbZJA8H3HXKxLQ7MzxByZb | KMNO / PYUSD | orca | 1.0014910997168478433531663343461559147605722 | 5172.4968 | 6.9818726987 |
| EYMwW3Y7k37G9e3Hfks7KCFv8r5Sict7fBCYLz3vvusQ | PYUSD / JitoSOL | orca | 0.9984881896 | 3935.7476 | 1.1744480331 |
| ECod6BDYQ5YmjXGPTr3uRXWRtvdPhC9kctwJavywbEMP | PYUSD / SPX | raydium\-clmm | 1.00099505 | 3548.5564 | 200.6577508298 |
| 6Wfzz7Xczn4pciH4LnvF79r34htiWpTXNPCFz4jWZpi3 | PYUSD / SOL | orca | 0.9986357508 | 1252.4232 | 115.4117665841 |
| 93LFgDE4gPfrUfuhnEYkhX7Fc5vcus7SKeMyj2TsSU4n | PYUSD / Y1 | raydium\-clmm | 0.9995059219 | 1250.4001 | 331.4510706542 |
| 6dxiAg9cfJvvY8NWhzZwaqHJDyjj5TFsCN9AZgawkzzi | PYUSD / fPHX | raydium | 0.9974236064 | 910.1733 | 64.3946399544 |
| 39GrsozbzM9Sg1U7EDnEtQ69fsVF3pmVtmV2DGDAQQJ5 | PYUSD / USDT | orca | 1.0046828783 | 649.9459 | 493.4664166991 |
| DKxWaBAJw6rD2NZjYSzG3f4S5wBRm1rbPPNDxPiP2R8P | PYUSD / PbP | raydium | 0.9988140349 | 556.288 | 79.6761351748 |
| HCQfBPfMhczUcaVjWcawmfpsiGaLbqcqp797y88BuK3b | PYUSD / XSGD | orca | 0.9996314934 | 48.6802 | 88.4517797702 |
| GVJfHJsvrsWZmVj2JVQ3KyY1n7azyi8Z2FdBPxucUe58 | PYUSD / USDC | manifest | 0.9996546143 | unknown | 11083491.084303 |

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
