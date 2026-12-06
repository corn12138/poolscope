# Security and data boundaries

PoolScope is read-only. It does not request wallet access, sign transactions,
hold funds or execute trades. Mint verification is not a token safety audit.

## Credentials

- Provider keys and credential-bearing RPC/Redis URLs are server environment
  variables. Never use a `VITE_*` prefix for them.
- `.env`, `.env.*` (except `.env.example`), `.local` and `.vercel` are excluded
  from Git. Private files are also excluded from Docker and Vercel uploads.
- HTTP responses, research exports and logs contain no upstream authorization
  headers or credential-bearing URLs. Provider errors use bounded messages.
- GitHub Actions has read-only repository permission and no provider secrets.
  Untrusted pull requests cannot deploy. Actions are pinned to commit hashes.
- Before publishing, scan source, Git history, browser bundles, exports and
  video material. If a real key is exposed, revoke/rotate it; deleting a file
  or rewriting history alone is insufficient.

## Public demo controls

The public demo and protected Preview use the same provider credentials and
Redis quota namespace. Their limits must therefore be shared, not multiplied
by environment. Redis failures fail closed. Application ingress limits, shared
provider/RPC quotas, response-size limits and timeouts protect upstream use.

The demo is a hackathon service on free-tier dependencies, without an uptime
SLA. Cached data retains its original retrieval time; stale and unknown states
remain visible. Local imports are unsigned observations, stay in the browser,
and do not create trusted RPC badges.

Display metadata is bounded before shared caching: names at 300 UTF-16 code
units, symbols and DEX identifiers at 100. The browser independently validates
these limits, caps decoded JSON responses at 256 KiB, and rejects non-JSON bodies.
Imported snapshots remain limited to 1 MiB and 20 pools. Markdown exports escape
provider text; external source links use fixed trusted hosts.

Client-side retry countdowns improve usability; authoritative quotas remain on
the server. Cancelling client waiting cannot reverse upstream work already done.
These controls and automated checks are not a third-party security audit.

## Reporting

Use this repository's private vulnerability reporting feature when available.
Do not put keys, tokens, private URLs or personal data in a public issue.
For ordinary bugs, share the request ID and a sanitized reproduction.
