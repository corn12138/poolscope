# PoolScope — three-minute demo script

Status: the recorded cut is approximately 2 minutes 11 seconds. It uses actual public-browser interactions, synthetic English narration and captions. The final transcript is in `web/public/demo/transcript.txt`; the recorded JSON and offline computation are beside it. This document is the longer rehearsal outline. Never show provider dashboards, local environment files, account pages or authentication output.

## 0:00–0:25 — The research question

Screen: open the public workspace with `?lang=en`. Show the two real research examples, then choose the PYUSD card. The exact issuer-confirmed mint is inserted automatically.

> A token can have similar prices across many pools while still depending heavily on one pool. PoolScope helps Solana researchers separate those two questions, then share the evidence behind their conclusions. You start with an exact mint address, not a ticker that another token could copy.

## 0:25–1:05 — A useful observation

Screen: show the live query timestamp and research brief. Read the actual returned percentages; do not substitute the archived case's values if they changed.

> This is CoinGecko's first page of indexed pools, not the entire market. The brief shows how much known sample liquidity would remain if we removed the largest pool's observation. It also tells us how many pools have usable data. Missing liquidity is not treated as zero.
>
> Now compare that with the price screen. It uses the unweighted median of positive prices and a disclosed ten-percent threshold. No flagged prices does not mean the liquidity is diversified or the token is safe. That distinction is the research insight, not simply another total-value card.

## 1:05–1:35 — Show the evidence boundary

Screen: expand calculation methods, point to the pool source link, then show mint evidence and expand “Account details and authorities”.

> Every claim has a pool address, source, timestamp and method. Independently, the server checks Solana's mainnet identity and the mint account at finalized commitment. PYUSD uses Token-2022. We explicitly distinguish mint base-structure verification from an audit of token extensions, pool reserves or price correctness. Unknown RPC results stay unknown.

## 1:35–2:10 — Reproduce and share

Screen: download the English brief and JSON. Open the downloaded Markdown. In a prepared terminal, run only the safe reproduction command below.

```bash
python3 scripts/reproduce-brief.py web/public/demo/sample.json
```

> The English brief includes the observations, formulas, all original pool values and attribution. The interface uses exact integer arithmetic. This separate Python Decimal script independently reproduces the calculations from the JSON, without an API key or network call. A reader can challenge the conclusion instead of trusting an opaque score.

## 2:10–2:40 — Compare observations carefully

Screen: import archived snapshot A and the newly exported B into Snapshot Compare. Keep “local, unsigned files” visible.

> Researchers can compare two observations by exact pool address. Missing pools stay separate from price changes. A pool leaving the first-page sample does not prove it closed. Files stay in the browser, and imported data cannot create a trusted RPC badge.

## 2:40–2:55 — Close with the actual delivery

Screen: return to the brief; show the README and test summary if time permits.

> Behind this read-only workflow are a Go API, server-only credentials, shared Redis caching and quotas, and a public Vercel deployment. Old data retains its timestamp, and dependency failures have explicit states. PoolScope turns a market-data query into a transparent, reproducible research note.

## Recording checklist

- Keep the narrative under three minutes; rehearse once with page transitions.
- Show real data with its actual timestamp. Keep the synthetic demo label visible if demonstrating that mode.
- Use the current query's JSON for the independent recomputation; the tracked example is a frozen observation, not current market data.
- Review the resulting video for readable numbers, audio and secret exposure before uploading.
- Add the public demo, repository and video URLs to the submission pack only after they exist and have been checked anonymously.
