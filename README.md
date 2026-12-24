# mYIELD Exit

A read-only desk for Montra's `mYIELD`: what redeeming it pays in cash, how to sell the 12 tokens without moving the pools too far, and a composite recipe that mirrors the same basket.

Live: https://montra-myield-exit.pages.dev/

## Why

`mYIELD` is Montra's staking reward. One share holds a 12-token basket, 186 shares exist, and the contract refuses transfers (`transfer()` reverts). There is no pool and no market price.

Redeeming in kind is free and can't be paused. Turning that redeem into cash is the hard part: 12 microcap tokens, each sitting in a pool with its own fee tier and depth.

## What it does

### Net Cash-Out Desk

Type an amount of `mYIELD`, or paste a `0x...` address and it reads the balance over RPC (`balanceOf`). For each leg you get the tokens, the USD value, the fee the vault's route would pay (launch pool hop, plus the 0.3% hub hop when routed through KNTQ), the pool's quote-side depth (`L / sqrt(P)`, from live liquidity, not market cap), the price impact, and the net cash.

### Batch-Exit Flow

A leg worth more than a day's volume is going to move its own pool. The planner splits each leg into slices of 10%, 25% or 50% of 24h volume, shows how long that takes and how much impact it saves, and copies the plan as CSV or JSON.

### MYX mirror

The same 12 legs and weights as a composite recipe (not minted yet), with each leg's weight, 24h change and target-weight drift read from the API.

## Run it

No build step, no dependencies. From the repo folder:

```sh
python -m http.server 4173
```

Then open `http://127.0.0.1:4173/`.

## Check the numbers

`verify.py` uses only the Python standard library. It calls `api.montramarkets.xyz` and `rpc.montramarkets.xyz` directly and prints NAV, the 24h change, supply, fees, depth and net cash for one prize ($1,250) and the whole pool ($15,000), so you can compare with the page.

```sh
python verify.py
```

Example output, 24 Dec 2026 (prices keep moving, so yours will differ):

```
NAV/share : $293.2966 (sale $293.10, HYPE $69.48)
24h change: -10.13%
Supply    : 185.95 shares (Vault $54,539.81)

1 prize ($1,250) -> 4.26 mYIELD:
  Nominal: $1,249.44 | Fee: $22.67 (1.81%) | Impact: $1.68 | Net: $1,225.10 (98.05%)
```

## Files

- `index.html`, `styles.css`, `app.js`: the app. Static, client-side, strict CSP, read-only (no wallet, no signature).
- `verify.py`: the verifier above.
- `og.png`: link preview image, 1200x630.
- `AUDIT.md`: the audit log.
