# PoolScope — submission pack

Status: public app, source and narrated video delivered; final entry not submitted. Do not interpret these ready-to-paste fields
as a submitted entry or a public X post.

## Links

- Demo: https://poolscope-umber.vercel.app/?lang=en
- Repository: https://github.com/corn12138/poolscope
- Video: https://poolscope-umber.vercel.app/demo/
- Reviewer guide: https://github.com/corn12138/poolscope/blob/main/docs/reviewer-guide.md
- CI: https://github.com/corn12138/poolscope/actions/workflows/ci.yml
- Track: https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/

## Short description

A stable price can hide concentrated liquidity. PoolScope turns CoinGecko's
Solana pool observations into transparent research briefs: largest-pool
dependence, price agreement, explicit coverage, and an independent finalized mint
check. Every finding includes source, time, formulas and raw values. Export the
English brief, independently reproduce it offline, or compare two snapshots
without uploading files. No wallet or login is required.

## What makes it different

The product distinguishes price agreement from liquidity diversification. It
gives researchers evidence they can challenge, rather than an opaque safety
score. An independent Python Decimal calculation reproduces the interface's
BigInt results. Missing data stays missing; mint verification never attests
prices or reserves; imported files cannot manufacture trusted verification.

## Technical implementation

React/TypeScript and Go, CoinGecko Pro pool data, Helius mainnet RPC, exact decimal
math, shared Redis caching/leases/quotas, and Vercel Services. Keys remain on the
server. GitHub CI runs frontend/backend tests, container builds and full-history
secret scans without provider credentials. The initial JavaScript budget is 90 KiB
gzip; validation and comparison modules load on demand. Untrusted text and JSON
streams are bounded. Cancellation preserves uncertainty, and 429 responses offer
a countdown with manual-only retries.

## Demonstration case

PYUSD: read the actual timestamp and first-page sample in the video/JSON. Compare
largest-pool dependence with the median price screen. Results are observations,
not an executable trade, safety rating, withdrawal simulation or market-wide
liquidity measurement. The video page provides the recorded JSON and research
brief for reproduction.

## Build scope

Created as an independent hackathon project from 4 December 2026. The data/RPC
pipeline, research workspace, bilingual presentation, reproducible exports,
comparison and distributed controls were built for this entry. No learning
exercise is represented as employment or a deployed customer system.

## Public-post draft — not posted

Stable prices can hide concentrated liquidity.

I built PoolScope for Long Tail: Solana research with @coingecko_api, source-linked findings and offline reproduction.

Try: https://poolscope-umber.vercel.app/?lang=en
Video: https://poolscope-umber.vercel.app/demo/
Code: https://github.com/corn12138/poolscope

@superteam

## Before final submission

- Recheck all three public links and current CI.
- Review the actual project description, screenshots and video.
- Publish the required X post only on the user's explicit instruction.
- Submit through the track listing only on the user's explicit instruction.
- Save the actual confirmation/receipt. API access approval is not a project submission.

## Submission facts — verified 5 December 2026

- Official deadline: **15 December 2026, 23:59 UTC** (18:59 New York / 16 December 07:59 Beijing).
- Internal target: **14 December, 07:00 New York / 20:00 Beijing**, leaving almost 36 hours.
- Official checklist: https://faint-thicket-5vqq.here.now/start/index.html
- Video: 130.838 seconds, English synthetic narration, captions, recorded application interaction.
- Screenshot selection: `docs/evidence/stage9-public-home.png`, `stage9-public-research.png`, `stage9-public-mobile.png`.
- Mandatory remaining external actions: X post tagging both accounts, then track submission and receipt.
- No prize, production SLA, customer usage or reserve-audit claim is made.
