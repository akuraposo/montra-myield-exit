#!/usr/bin/env python3
"""Independent verifier for mYIELD Exit numbers against Montra public API + RPC."""

import json
import math
import urllib.request

API = "https://api.montramarkets.xyz/api"
RPC = "https://rpc.montramarkets.xyz"
VAULT = "0xaf4c89ec19e12f26cf1a96912265a32aa0e2530e"


def get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": "myield-exit-verify/1.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read().decode())


def get_supply():
    body = json.dumps({
        "jsonrpc": "2.0", "id": 1, "method": "eth_call",
        "params": [{"to": VAULT, "data": "0x18160ddd"}, "latest"],
    }).encode()
    req = urllib.request.Request(RPC, data=body, headers={"content-type": "application/json", "User-Agent": "myield-exit-verify/1.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        res = json.loads(r.read().decode()).get("result")
    return int(res, 16) / 1e18 if res else None


def main():
    my = get_json(f"{API}/myield")
    st = get_json(f"{API}/staking")
    supply = get_supply()

    holdings = my["holdings"]
    metas = {}
    for h in holdings:
        try:
            metas[h["token"]] = get_json(f"{API}/tokens/{h['token']}")
        except Exception:
            metas[h["token"]] = {}

    nav_hype = sum(int(h["worthPerShare"]) / 1e18 for h in holdings)
    unit_usd = float(st["unitUsd"])
    hype_usd = unit_usd / nav_hype
    sale_usd = (int(my["value"]["sale"]) / 1e18) * hype_usd

    now_ms = my.get("readAt") or 0
    hist = my.get("history") or []
    change_24h = None
    if hist and now_ms:
        target = now_ms - 86400000
        ref = min(hist, key=lambda x: abs(x["t"] - target))
        if abs(ref["t"] - target) <= 6 * 3600000:
            ref_nav = int(ref.get("marked") or ref["sale"]) / 1e18
            marked_hype = int(my["value"].get("marked") or my["value"]["sale"]) / 1e18
            if ref_nav > 0:
                change_24h = (marked_hype / ref_nav - 1) * 100

    print(f"NAV/share : ${unit_usd:.4f} (sale ${sale_usd:.2f}, HYPE ${hype_usd:.2f})")
    if change_24h is not None:
        print(f"24h change: {change_24h:+.2f}%")
    if supply is not None:
        print(f"Supply    : {supply:.2f} shares (Vault ${supply * unit_usd:,.2f})")

    legs = []
    for h in holdings:
        m = metas[h["token"]]
        worth_usd = (int(h["worthPerShare"]) / 1e18) * hype_usd
        routes = h.get("route") or []
        total_fee_bps = sum(int(x.get("feeBps") or 0) for x in routes) if routes else int(h.get("feeBps") or 0)
        is_hub_only = bool(routes) and all(x.get("kind") == "hub" for x in routes)
        launch_hop = next((x for x in routes if x.get("kind") != "hub"), routes[0] if routes else {"kind": "pool", "impactBps": 0})
        live, pool, q = m.get("live") or {}, m.get("pool") or {}, m.get("quote") or {}
        depth = None
        if not is_hub_only and live.get("sqrtPriceX96") and live.get("activeLiquidity") and (q.get("usd") or 0) > 0:
            sqrt_p = int(live["sqrtPriceX96"]) / (2 ** 96)
            liq = int(live["activeLiquidity"])
            raw_q = liq * sqrt_p if pool.get("quoteIsCurrency0") is False else liq / sqrt_p
            depth = raw_q / (10 ** (q.get("decimals") if q.get("decimals") is not None else 18)) * q["usd"]
        legs.append({
            "sym": h["symbol"], "worth": worth_usd, "fee_bps": total_fee_bps,
            "kind": "hub" if is_hub_only else (launch_hop.get("kind") or "pool"), "depth": depth, "vol24": float(m.get("volume24hUsd") or 0),
        })

    for label, usd_target in [("1 prize ($1,250)", 1250), ("Whole pool ($15,000)", 15000)]:
        amt = round(usd_target / unit_usd, 2)
        tot_val = tot_fee = tot_imp = tot_net = 0.0
        for l in legs:
            val = l["worth"] * amt
            fee = val * l["fee_bps"] / 1e4
            imp = min(val, (val * val) / (2 * l["depth"])) if l["depth"] else 0.0
            net = max(0.0, val - fee - imp)
            tot_val += val; tot_fee += fee; tot_imp += imp; tot_net += net
        print(f"\n{label} -> {amt:.2f} mYIELD:")
        print(f"  Nominal: ${tot_val:,.2f} | Fee: ${tot_fee:,.2f} ({tot_fee/tot_val*100:.2f}%) | Impact: ${tot_imp:,.2f} | Net: ${tot_net:,.2f} ({tot_net/tot_val*100:.2f}%)")


if __name__ == "__main__":
    main()
