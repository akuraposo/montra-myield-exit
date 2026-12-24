# mYIELD Exit

Read-only net cash-out desk, batch-exit planner, and composite mirror recipe for Montra's `mYIELD`.

Live: https://montra-myield-exit.pages.dev/

## Why

`mYIELD` is Montra's staking reward: a 12-token basket whose contract refuses transfers (`transfer()` reverts). There is no pool and no direct market price. Redeeming in kind is fee-free and cannot be paused, but exiting into cash means selling 12 microcap tokens across pools with different fee tiers and active liquidity depths.

## What it does

- **Net Cash-Out Desk**: enter any `mYIELD` amount (or look up a `0x...` holder balance via RPC `balanceOf`) to see each leg's tokens, USD value, multi-hop pool fees (`launch + hub`), active quote-side depth (`L / sqrt(P)`), first-order price impact, and net cash out.
- **Batch-Exit Flow**: splits exits into `10%`, `25%`, or `50%` of 24h volume per slice, shows parallel elapsed time and sliced impact savings, and exports the plan as CSV or JSON.
- **MYX Mirror Recipe**: displays the 12-leg basket weights, `24h` token changes, and `targetBps` drift read live from Montra's API.

## Run locally

No build step or dependencies required. Serve the directory with any static server:

```sh
python -m http.server 4173
```

Then open `http://127.0.0.1:4173/`.

## Independent verification

`verify.py` uses Python 3 standard library only and queries `api.montramarkets.xyz` and `rpc.montramarkets.xyz` directly to reproduce NAV, 24h change, supply, fees, depth, and net cash-out totals:

```sh
python verify.py
```

## Files

- `index.html`, `styles.css`, `app.js`: static client-side app (strict CSP, read-only).
- `verify.py`: standalone API + RPC verifier.
- `og.png`: Open Graph preview image (`1200x630`).
- `AUDIT.md`: audit log.
