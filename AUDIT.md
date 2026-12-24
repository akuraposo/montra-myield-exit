# mYIELD Exit — full audit (24 Dec 2026)

Scope: `index.html`, `styles.css`, `app.js` served at `http://localhost:4173`.
Metode: `impeccable` (craft-floor + operate mode), `high-end-visual-design`, `web-design-guidelines`
(rules + browser verification), live DOM audit via headless Chromium, review visual via screenshot,
uji fungsi/edge-case via JS di halaman, rekonsiliasi angka vs API (`/api/myield`, `/api/staking`, `/api/tokens`).

Status: semua temuan **Fixed**, kecuali yang ditandai *deliberate* / *open*.

---

## 1. Temuan & perbaikan

### 1a. Craft-floor bans (impeccable)

| # | Temuan | Aksi |
|---|---|---|
| 1 | **Eyebrow di atas H1** (`Montra Holidays · Composites track`) — ban | Dihapus dari atas; jadi caption kecil di bawah CTA (`.meta-line`) |
| 2 | **Section numbers** `00 — / 01 — / 02 — / 03 —` — ban | Dihapus. Heading berdiri sendiri; anchor `#desk #batch #mirror #method` tetap |
| 3 | **feTurbulence grain overlay** — ban | Dihapus (`.grain` + CSS-nya) |
| 4 | **Unicode `↗` sebagai ikon** — ban | Diganti inline `<svg>` stroke 1.6 (nav + CTA hero), `aria-hidden` |
| 5 | **4 kartu KPI identik** (cards-as-structure) | Jadi satu **ledger strip** hairline (`gap:1px` di atas `background:var(--line)`), bukan kartu mengambang |
| 6 | **Radii 28/20** (di luar 12–16) | `shell 22 / core 16` |
| 7 | **Mono untuk label** (bukan data) | Label/eyebrow/th pakai **Geist** (sans) tracking; mono hanya untuk angka, kode, data |
| 8 | **Browser surfaces belum di-theme** | `::selection`, `caret-color`, `scrollbar-color` + `::-webkit-scrollbar`, `:focus-visible` (outline lime 2px/3px), `scroll-padding-top` |
| 9 | Hero-metric card (NAV $ + label + stats) — pola reflex | **Deliberate**: ini kartu NAV sertifikat, isinya data kontrak (supply/vault/transfer/redeem). Dipertahankan; angka diperkecil (66→) supaya kalah dari H1 |

### 1b. Web Interface Guidelines

| Area | Temuan | Aksi |
|---|---|---|
| Semantik | 1 `<h1>` ✓, urutan H1→H2→H3 ✓, `lang=en` ✓, tidak ada `<img>` | pass |
| Tabel | Tanpa `<caption>` | Ditambah `<caption class="sr-only">` + `scope="col"` di semua `<th>` |
| Skip link | Tidak ada | `<a class="skip" href="#desk">` tampil saat `:focus` |
| Landmark | `<main>` tanpa id | `id="main"`; nav `aria-label="Sections"` |
| Form | input tanpa `name`/`autocomplete` | `name="amount" autocomplete="off" spellcheck="false" aria-describedby="amt-usd"`; `<label for>` |
| Async update | KPI berubah tanpa pengumuman | `aria-live="polite"` di `#kpis` |
| Focus | tidak ada focus style | `:focus-visible` outline lime; target nav link `padding:9px 2px` |
| Anchor | tertutup nav fixed | `html{scroll-padding-top:104px}` |
| Dark mode | tanpa `color-scheme` | `<meta name="color-scheme" content="dark">` + `:root{color-scheme:dark}`; `theme-color #08080a` |
| Favicon | 404 | inline SVG data-URI favicon |
| Typography | heading tanpa balance | `h1,h2,h3,.display{text-wrap:balance}`; `p{text-wrap:pretty}` |
| Touch | default | `touch-action:manipulation`, `-webkit-tap-highlight-color:transparent` |
| Motion | `prefers-reduced-motion` hanya untuk hero | media-query global: `animation:none`, `scroll-behavior:auto` |
| Noscript | tidak ada | `<noscript>` note |

### 1c. Kontras terukur (computed, warna teks vs latar)

Semua ≥ 4.5:1 (bahkan ≥ 7.8:1):

| Selector | px | ratio | | Selector | px | ratio |
|---|---|---|---|---|---|---|
| `.sub` | 18 | 10.58 | | `#legs td` | 14 | 13.82 |
| `.sechead-sub` | 15 | 8.86 | | `#legs th` | 11 | 8.27 |
| `.m-item p` | 14 | 8.27 | | `.facts dt` | 11 | 7.88 |
| `.facts dd` | 12 | 16.41 | | `.kpi .k` / `small` | 11/12 | 8.27 |
| `.kpi .v` | 30 | 16.41 | | `.navlinks a` | 13 | 15.08 |
| `.why-sub` | 15 | 7.88 | | `.fine` / `.hint` / `.lab` | 11–12 | 8.27 |
| `.legs-strip` | 12 | 7.88 | | `.tag` | 11 | 9.68 |

### 1d. Temuan visual (review screenshot)

| Temuan | Aksi |
|---|---|
| Input tampil `0` padahal KPI ~$1,250 | `$('#amt').value = S.amt` saat load |
| Caption `≈$1,250.01` vs KPI `$1,250.84` | Caption pakai `S.nav` = Σ`worthPerShare` (bukan `value.sale`) → sama persis |
| `¼` ter-render jadi `4` di Geist Mono | label preset → `1/4 pool · $3,750` |
| Grid MYX 5 kolom × 12 → baris terakhir ada blok abu kosong | grid `repeat(4,1fr)` (12 = 3×4), mobile 2 kolom |
| `pending mint — recipe & weights read live below` pecah 2 baris | `pending mint · recipe below` |
| Subline `marked … 24h NAV …` terbaca kontradiktif (+0.43% vs marked) | urutan dibalik: `24h +0.43% · marked $4.4161` |
| KNTQ (tanpa market cap) dapat depth palsu `$1,000` + impact `$1.00` | `depth = null` → tampil `—`, impact 0 |
| Ticker wrap 10+2 & ragged | grid **6 kolom × 2 baris**, bobot rata kanan per kolom (`<em>`) |
| Net cash KPI sama besar dengan input | `.kpi.net .v` 36px + tint lime |
| Preset tidak ada state terpilih | `aria-pressed` + `.on` (border lime) + auto-sync saat ketik |
| Header tabel `Net cash` vs KPI `Net cash out` | header tabel → `Net cash out` |
| `3,397 shares minted against 186` (tenses) | `3,397 shares to mint against 186` |
| Tinggi CTA lime vs ghost beda | `.btn-ghost` padding 18px |
| Tabel terpotong (scroll dalam kartu) | by design: `.ledger .core{overflow-x:auto}`, caption sr-only |

---

## 2. Uji fungsi & edge case (live DOM)

| Input | Hasil |
|---|---|
| default (1 prize) | `283.15 mYIELD` → Nominal `$1,250.85` · Fee `$21.58` (1.72%) · Impact `$0.14` · Net `$1,229.13` (98.26%) ✓ |
| `-5` | di-clamp → KPI nol, tabel empty-state ✓ |
| `0` | empty-state di tabel legs & batch ✓ |
| `100,000,000` | impact di-cap ke nilai leg → Net `$0.00` (tidak negatif), 0 sel negatif ✓ |
| preset `whole pool` | 3,397.76 mYIELD → Net `$14,730.30` (98.1%) ✓ |
| klik preset | chip `.on` + `aria-pressed="true"` ✓ |
| error API | blok `.err` di hero (diuji saat fetch gagal) ✓ |

Rekonsiliasi angka (contoh, 1440px, 24 Dec 04:52 UTC):
`283.15 × 4.4176 = 1,250.85` · `21.58 / 1,250.85 = 1.72%` · `1,250.85 − 21.58 − 0.14 = 1,229.13` ·
`1,229.13 / 1,250.85 = 98.26%` · bobot 12 leg = 99.93% (pembulatan; Σ bps = 9994) ·
`$15,000 ÷ 4.4132 = 3,399 mYIELD` · `3,399 / 185.95 = 18.3×` · Vault `185.95 × 4.4161 = $821`.

---

## 3. Responsive

| Lebar | Hasil |
|---|---|
| 1440 | `scrollWidth − innerWidth = −10` (scrollbar) ✓ |
| 390 (emulasi mobile) | `innerWidth 390 = scrollWidth 390` ✓; tabel scroll di dalam kartu; grid 1 kolom; strip 3 kolom |
| 640 breakpoint | KPI 1 kolom, h1 36–50px, CTA full-width, kode wrap |

Catatan: `--window-size=390` di Edge headless tidak bisa < ~500px (batas window), jadi verifikasi 390 dilakukan via CDP `setDeviceMetricsOverride(mobile=true)`.

## 4. Performa

- 3 file saja (tanpa build, tanpa library): `index.html` 9.6 KB · `styles.css` 17.4 KB · `app.js` 13.1 KB (**≈ 12.7 KB gzip total**).
- 1 stylesheet Google Fonts (Instrument Serif · Geist · Geist Mono) + preconnect.
- 21 request, tanpa gambar, tanpa framework, tanpa animasi JS (hero lift = CSS keyframes).
- `backdrop-filter` dan blur-filter dihapus (di environment software-render bikin renderer berat).

## 5. Yang sengaja dibiarkan / masih terbuka

1. **Kartu NAV hero** = pola "hero-metric" (deliberate, berisi data kontrak nyata).
2. **Pembulatan ±$0.01** di kolom net per-baris (nilai penuh dihitung, hanya tampil dibulatkan; total pakai `≈`).
3. **`String.replace` → `Intl.NumberFormat`** untuk angka: masih format `en-US` manual + `toLocaleString`; belum pakai `Intl.NumberFormat` eksplisit (setara untuk en-US).
4. **Tanggal** footer ISO UTC (`2026-12-24 04:52 UTC`) belum `Intl.DateTimeFormat`.
5. **MYX address** masih "pending mint" — belum ada composite on-chain (butuh wallet + HYPE di Elysium).
6. **ENTRY.md** kolom Telegram dan Links masih placeholder.
7. **Model impact** = pendekatan constant-product (depth ≈ market cap) dan cap ke nilai leg — pendekatan, bukan simulasi v4 Quoter; sudah dilabeli di Method + footnote.
8. **Data snapshot**: harga mYIELD berubah (4.39 → 4.42 dalam 1 jam); semua angka render ulang tiap load.

## 6. Skor review visual

- Hero: **8.5/10** (review terakhir: "editorial, expensive, heading carries the page alone").
- Sebelum audit: 7.5/10.

---

# Pass 2 — 24 Dec 2026, ~05:15 UTC

Metode tambahan: **axe-core 4.10.2** (WCAG 2A/2AA + best-practice) di 1440 & 390, sweep
viewport 320/360/390/480/768/1024/1280/1440/1920, uji keyboard (Tab), audit kode mati
(selector CSS & fungsi JS tak terpakai), verifikasi ulang definisi angka dari data mentah.

## Temuan pass 2

| # | Severity | Temuan | Bukti | Aksi |
|---|---|---|---|---|
| 1 | **High (data salah)** | **"24h +0.43%" bukan perubahan 24 jam.** Kode membandingkan dua titik `daily` terakhir (24 Dec 04:51 vs 23 Dec 23:50 = 5 jam). Perubahan 24 jam sebenarnya **−5.18%** (bandingkan `value.sale` dengan titik `history` terdekat `readAt−24h`, 23 Dec 05:01). | `/api/myield` → `daily[-1]/daily[-2] = +0.43%`; `history`@now−24h → `−5.18%` | Hitung dari `history` (titik terdekat `readAt − 24h`, toleransi 6 jam), fallback ke `daily` hanya kalau history tidak ada. Sekarang tampil `24h −5.18%` |
| 2 | Low | `aria-live="polite"` di seluruh blok KPI → screen reader mengumumkan 4 kartu tiap ketikan | audit manual | `aria-live` dicabut dari `#kpis`; ditambah `<p id="live" role="status" aria-live="polite" class="sr-only">` yang di-update **debounced 500 ms** dengan 1 kalimat: "Net cash out $435.62, 98.27% of $443.30 for 100 mYIELD." |
| 3 | Low (axe di mobile) | Wrapper tabel `overflow-x:auto` tidak bisa difokus keyboard → di layar sempit, pengguna keyboard tidak bisa menggeser tabel | `role`/`tabindex` belum ada; axe rule `scrollable-region-focusable` | `<div class="core" role="region" aria-label="… scrolls horizontally on narrow screens" tabindex="0">` untuk kedua ledger |
| 4 | Low | `em` bobot di strip 3px melewati viewport pada **320px** | sweep: `EM@323` | `@media (max-width:380px){.legs-strip{grid-template-columns:repeat(2,minmax(0,1fr));font-size:11px}}` |
| 5 | Low | Kode mati: `observeReveal` + `_io` di app.js; CSS `.m-no`, `.up`, `.down` | grep | Dihapus semua |
| 6 | Trivial | Apostrof lurus `'` di `<meta name="description">` | scan | Jadi `’` |

## Hasil pass 2 (semua diukur, bukan asumsi)

| Cek | Hasil |
|---|---|
| **axe-core 4.10.2** violations | **0** di 1440×900 · **0** di 390×844 (incl. `scrollable-region-focusable`) |
| axe `incomplete` | `color-contrast` saja (latar gradien) → ditutup ukur manual §1c (min 7.88:1) |
| Overflow halaman | 320→1920 semua `scrollWidth == innerWidth` (kecuali scrollbar −10 desktop) |
| Tabel | `table` 1076px di dalam `.core{overflow-x:auto}` — scroll internal, bukan overflow halaman |
| Elemen terpotong (`scrollWidth>clientWidth`) | hanya `<caption class="sr-only">` (memang di-clip) |
| Keyboard | Tab pertama → `.skip` (top 14px, outline solid 2px) ✓; preset = `<button>` native ✓ |
| Live region | "Net cash out $435.62, 98.27% of $443.30 for 100 mYIELD." (100 mYIELD) ✓ |
| Performa (1440) | 20 request · **31 KB** transfer (3 file: 17 KB CSS + 13 KB JS + 1 KB font CSS; font woff2 cross-origin tak terhitung) · DCL 100 ms · load 255 ms |
| Angka | 24h kini `−4.88%`…`−5.18%` (bergerak sesuai data) — cocok dengan hitung ulang independen |
| Edge case (ulang) | −5 → 0 + empty state · 0 → empty state · 10⁸ → net $0, 0 sel negatif · preset $15k → net $14,730.30 ✓ |

## Sisa yang masih terbuka (tidak berubah dari pass 1)

1. Kartu NAV hero = pola hero-metric (**deliberate**, isi data kontrak).
2. Pembulatan ±$0.01 di kolom net per baris (total pakai `≈`).
3. Tanggal footer masih string ISO UTC manual (belum `Intl.DateTimeFormat`).
4. MYX address masih "pending mint".
5. `ENTRY.md`: Telegram + Links masih placeholder.
6. Model impact ≈ AMM constant-product (depth ≈ mcap), cap ke nilai leg — dilabeli di Method.
7. Ukuran font woff2 tidak terukur dari browser (cross-origin tanpa Timing-Allow-Origin).

---

# Pass 3 — 24 Dec 2026, ~05:20 UTC

Fokus pass 3: **verifikasi model angka terhadap sumber on-chain** (bukan cuma konsistensi internal),
audit permukaan data/klaim (field API mana yang benar-benar dipakai), dan audit klaim copy.

## Temuan pass 3

| # | Sev | Temuan | Bukti | Fix |
|---|---|---|---|---|
| 1 | **High (model salah)** | **Depth = `marketCapUsd` → impact terlalu kecil 10×.** Kode menganggap kedalaman pool ≈ market cap. Padahal kedalaman sisi-quote pool sebenarnya = `L ÷ √P` dari state live (`live.activeLiquidity`, `live.sqrtPriceX96`, `pool.quoteIsCurrency0`, `quote.decimals`, `quote.usd`). UNSEEN: mcap $1.16M vs **depth nyata $60.9k** (19×). Trade nyata 3.16 HYPE menggeser harga UNSEEN 0.71% = 2X/x dengan x≈895 HYPE ✓ cocok dengan rumus. | trade `/trades`: 174,064 UNSEEN (3.16 HYPE) → harga 0.0000183616→0.0000182313 (−0.71%); `live.activeLiquidity`=2.0886e23, √P=234.9 → x=889 HYPE=$$60.9k | Depth dihitung dari `live` (fallback `590000/impactBps` untuk route non-hub tanpa live). **Impact 1 prize: $0.14 → $1.42** (0.11% nominal); seluruh pool $15k: $20 → **$203**. Depth per leg sekarang $24k–$61k (bukan mcap $0.18M–$13M) |
| 2 | **High (dua NAV di satu halaman)** | Hero menampilkan **`value.sale`** ($4.4159) sebagai "NAV per share", sementara baris & total meja memakai **Σ`worthPerShare` = `value.marked`** ($4.4277) → caption bilang "at $4.4277 per share" tapi headline $4.4159. Perubahan 24h juga dihitung di seri `sale`. | `/api/myield`: Σworth=4.42767=marked; sale=4.42472 | Satu basis: **NAV = marked (Σ worthPerShare)**, `sale` tampil di sebelahnya (`24h −5.74% · sale $4.3900`), 24h dihitung dari `history[].marked` |
| 3 | Med | **Fee diambil dari `holding.feeBps`** (fallback 30 kalau null) padahal tiap holding punya `route[]`: hub 0.3% vs launch pool 1–5%. MONTRA/BLOB ikut kena 1%/5% padahal route hub 0.3% tersedia; KNTQ `feeBps: null` → dapat 30 hasil hardcode. | `route` KNTQ: `{kind:'hub', feeBps:30, impactBps:0}`; MONTRA: hub 30 + launch 100 | Ambil route termurah (`feeBps + impactBps`). MONTRA/BLOB/KNTQ → **0.3% hub**, depth kolom → `hub`; blended tier 1.72% → **1.55%** |
| 4 | Med | **`findMyx()`** narik `/api/composites` sampai 7 halaman tiap load, dan kalau ada composite simbol "MYX" milik siapa pun, halaman mengklaim **"Live on-chain — 0x…"** (klaim tak terverifikasi + link). | kode `findMyx()` + `#mirror-status` innerHTML | Dihapus. Status tetap "pending mint · recipe below"; **request 20 → 18**; ikon `↗` unicode ikut hilang dari kode |
| 5 | Low | Copy Method bohong: "**Depth ≈ market cap: Montra seeds the whole supply**" — salah (lihat #1). Juga "Fee is the pool's own tier 1–5%" (hub 0.3% tidak disebut). | Method §Depth & impact, `.fine` | Ditulis ulang: depth = L÷√P dari state live "not market cap, which is ~19× deeper than the pool"; fee = route termurah (0.3% hub / 1–5% pool); hub → "no measurable impact at these sizes" |
| 6 | Low | Batch plan menampilkan "~6.0 h" (`slices × 0.5`) tapi asumsi 30 menit/slice **tidak pernah disebut**; efek slicing ke impact juga tidak dijelaskan padahal impact ∝ size². | `renderBatch` plan string | Batch note + Method §Absorption: "~30 min apart", "n slices divide impact by n" |
| 7 | Low | Fallback supply hardcoded `'186'`; `#stamp` pakai waktu render (`new Date()`), bukan `my.readAt` | kode | Supply null → `—`; stamp dari `readAt` (`Snapshot 2026-12-24 05:07 UTC`) |

## Hasil verifikasi pass 3

| Cek | Hasil |
|---|---|
| Angka setelah model baru | 1 prize (284.55 mYIELD): nominal **$1,249.99** · fee **$19.40** (1.55%) · impact **$1.42** · net **$1,229.17** (98.33%). Whole pool: net ≈ 97% (impact ~$203) |
| Depth per leg (live) | UNSEEN $60.9k · LiquidV $59.8k · EQTR $49.3k · HERMES $43.7k · TIDE $36.0k · EACCAT $32.4k · LEASH $31.3k · YTR $26.3k · NUM $23.9k · hub: MONTRA/BLOB/KNTQ → `hub` |
| Cross-check formula impact | trade 3.16 HYPE di UNSEEN → ΔP/P 0.71% ≈ 2X/x (x=895 HYPE) ✓; depth on-chain vs depth tersirat `route.impactBps` (≈$118 quote) cocok dalam ~5% |
| axe-core | **0 violations** (1440×900) | 
| Request | **18** (turun dari 20; findMyx 2 panggilan hilang) |
| Edge case | `1e7` → net tetap ≥ $0 (0 sel negatif), impact ke-cap per leg ✓; 0/−5 → empty state ✓ |
| Dump DOM | 12 baris, `$4.3929` NAV · `24h −5.74% · sale $4.3900` · `hub` di kolom Depth · tanpa `.err` ✓ |

---

# Pass 4 — 24 Dec 2026, ~05:25 UTC

Fokus pass 4: **verifikasi satuan/denominasi angka terhadap sumber resmi** (unitUsd), verifikasi
klaim kontrak lewat RPC (bukan cuma docs), dan rekonsiliasi angka ENTRY.md.

## Temuan pass 4

| # | Sev | Temuan | Bukti | Fix |
|---|---|---|---|---|
| 1 | **Critical (satuan salah 68×)** | **`worthPerShare` & `value.*` itu HYPE, bukan USD.** Halaman menampilkan NAV `$4.39/share` padahal 1 mYIELD = 4.39 **HYPE** = **$301.26**. Akibatnya semua angka dolar salah 68.5×: NAV/share, Vault ($818 → **$56,020**), jumlah mYIELD yang di-mint untuk $15,000 (3,399 → **49.8**; "18.3× supply" → **0.27×**), dan "1 prize = 283 mYIELD" → **4.15 mYIELD**. | `/api/staking → unitUsd 301.39`; navHype 4.39509 × HYPE/USD 68.5735 = 301.39 ✓; `value.sale` 4.384 HYPE × 68.57 = $300.6 | Sumber USD resmi: **`unitUsd`** → `S.px`; `hypeUsd = unitUsd / navHype`; tiap leg `worth = worthHype × hypeUsd`; `sale` ikut dikonversi. Tokens/share diambil langsung dari `heldPerShare` (bukan worth/price). Copy "why" (50 mYIELD · 0.27× of today's supply), Method §NAV & §Tokens ditulis ulang; `why-x-cap` → "of today's supply" |
| 2 | Med | **Klaim "Transfer refused by contract" belum pernah diverifikasi on-chain** (asalnya docs) | `eth_call transfer()` dari alamat mana pun → `execution reverted, data 0xf7c0f77a` ✓; `paused()` = false ✓; `totalSupply()` = 185.954478 ✓ sama dengan hero | Klaim sekarang terverifikasi; tidak ada perubahan kode |
| 3 | Med | **ENTRY.md masih pakai angka pass-1** (3,423 mYIELD / 18.4× / 285 mYIELD / $4.38/share / TVL $815) — semua keliru 68× | grep ENTRY.md | Diperbarui ke satuan USD: ~50 mYIELD (0.27× supply), 4.15 mYIELD per prize, $301.26/share, TVL $56,020, history `daily` ditandai HYPE, "transfer() reverts 0xf7c0f77a" |
| 4 | Low | Tabel leg "You get" pakai `worth/price` (rawan beda quote per leg: MONTRA di-quote KNTQ) | `heldPerShare` tersedia di API | Tokens = `heldPerShare / 10^decimals` langsung (persis API) |
| 5 | Low | `why-x` format `0.3×` untuk 0.27× | `toFixed(1)` | <1 → 2 desimal (`0.27×`), ≥1 → 1 desimal |

## Hasil verifikasi pass 4

| Cek | Hasil |
|---|---|
| NAV & turunannya | `$301.2594`/share · sale `$301.06` · 24h **−6.28%** · Vault **$56,020.54** · supply 185.95 · stakers 273 |
| "Why" | `On 25 December, 50 mYIELD lands in winners' wallets.` · **0.27× of today's supply** · 1 prize = **4.15 mYIELD** |
| 1 prize (4.15 mYIELD) | nominal $1,250.23 · fee $19.40 (1.55%) · impact $1.42 (0.11%) · net **$1,229.41** (98.33%) |
| Whole pool (49.83 mYIELD) | nominal **$14,999.06** · fee **$232.73** · impact **$204.15** · net **$14,562** (97.1%) · NUM **59.7%** of daily flow (6 slices) · EACCAT **33.2%** (4 slices) |
| RPC | totalSupply 185.954478 ✓ · transfer() revert 0xf7c0f77a ✓ · paused() false ✓ |
| axe-core | **0 violations** (1440×900) |
| Dump DOM | 12 baris, `4.15` default, tanpa `.err` ✓ |

---

# Pass 5 — 24 Dec 2026, ~05:40 UTC

Fokus pass 5: **failure modes** (API / staking / RPC mati satu-satu), **hardening** (CSP, referrer),
akurasi klaim angka di copy setelah fix satuan, dan verifikasi ulang independen semua angka.

## Temuan pass 5

| # | Sev | Temuan | Bukti | Fix |
|---|---|---|---|---|
| 1 | Med | **Tanpa CSP & tanpa referrer policy** — situs statis dengan data API pihak ketiga, tak ada pembatas script/style/connect | `Content-Security-Policy` & `meta name=referrer` absen | Ditambah `<meta http-equiv="Content-Security-Policy">`: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://api.montramarkets.xyz; connect-src 'self' https://api.montramarkets.xyz https://rpc.montramarkets.xyz; base-uri 'none'; form-action 'none'; object-src 'none'` + `referrer strict-origin-when-cross-origin`. Terbukti: injeksi script CDN diblokir; font Google + fetch API tetap jalan |
| 2 | Low (klaim copy) | Method: "market cap … **~19×** deeper than the pool" — cuma benar untuk UNSEEN (19.1×) & LiquidV (18.4×); leg lain **7.4–12.0×** (NUM 7.4, TIDE 8.8, EACCAT/YTR 9.0, …) | mcap/depth per leg dari API | Copy → "runs **7–19×** deeper than the pool at this snapshot" |
| 3 | Low (failure mode) | RPC mati → `supply=null` → why-sub jadi **"against — in existence"** | simulasi `fetch` RPC reject | Kalimat kondisional: tanpa supply → "50 shares to mint." saja; dengan supply → "against 186 in existence" |
| 4 | Low (failure mode) | API `/myield` mati → hero masih `Loading…`, mirror `Checking…`, tabel kosong tanpa pesan di tabel | simulasi fetch reject | Catch: `#big-px-sub`/`#why-sub` dikosongkan, `#mirror-status` → `unavailable`, tbody `#legs` → "The API could not be reached. Reload to try again.", plus paragraf `.err` yang sudah ada |
| 5 | Low (a11y) | Skip link `#desk` tidak memindahkan fokus (target tanpa `tabindex`) | audit keyboard | `#desk` → `tabindex="-1"`, CSS `#desk:focus{outline:none}` |

## Hasil verifikasi pass 5

| Cek | Hasil |
|---|---|
| Rekonsiliasi independen (Python vs DOM) | navHype 4.39012 · unitUsd 301.02 · hypeUsd 68.567 · Σ leg USD = px (301.0193 = 301.0193) ✓ · 24h −6.33% cocok ✓ |
| 1 prize (4.15) | $1,249.23 · fee $19.39 (1.55%) · impact $1.42 · net $1,228.43 (98.33%) ✓ sama dengan halaman |
| Whole pool (49.83) | $14,999.79 · fee $232.78 · impact **$204.12** (terbesar: UNSEEN $38.5, EACCAT $36.8, YTR $28.7) · net $14,562.89 (97.09%) ✓ |
| mcap ÷ depth | 7.4–19.1× (9 leg launch pool) → copy sudah pakai rentang |
| Simulasi `/staking` mati | fallback `navHype × HYPE/USD` → NAV `$300.99` tetap tampil, tanpa error ✓ |
| Simulasi RPC mati | Supply/Vault `—`, why-sub "50 shares to mint." ✓ |
| Simulasi `/myield` mati | placeholder bersih, status `unavailable`, tabel pesan jelas, `.err` muncul ✓ |
| CSP | aktif; script CDN diblokir (bukti); font Instrument Serif & Geist `document.fonts.check` true; 12 baris render ✓ |
| axe-core (CSP di-bypass khusus audit) | **0 violations** ✓ |
| Preset awal | `1 prize · $1,250` otomatis ter-highlight (`aria-pressed=true`) ✓ |
| CSS mati / link | 0 kelas CSS tak terpakai; 1 link eksternal dengan `rel="noreferrer"` ✓ |

## Status keseluruhan setelah 5 pass

- **Critical/High yang ditemukan & diperbaiki**: 24h change salah definisi (P2), depth = mcap (P3), dua basis NAV (P3), satuan HYPE vs USD 68× (P4), klaim "Live on-chain" tak terverifikasi (P3).
- **Yang tersisa (disengaja / terbuka)**: hero-metric card (deliberate), pembulatan ±$0.01 per baris, tanggal footer masih ISO manual, MYX belum di-mint, ENTRY.md: Telegram + Links placeholder, model impact = CPMM orde-1 (bukan simulasi tick-by-tick v4), ukuran font woff2 tak terukur dari browser.

---

# Pass 6 — 24 Dec 2026, ~05:55 UTC

Fokus pass 6: **validitas HTML (html-validate)**, **WCAG 1.4.12 text spacing**, **zoom 200%**,
perilaku live-region saat load, robustness parsing data per-leg, dan kelengkapan meta untuk submission.

## Temuan pass 6

| # | Sev | Temuan | Bukti | Fix |
|---|---|---|---|---|
| 1 | Med | **3 error html-validate**: `<!doctype html>` huruf kecil (doctype-style); 2× `role="region"` di `<div>` (prefer-native-element) | `npx html-validate@9 index.html` | `<!DOCTYPE html>`; wrapper ledger → `<section class="core" aria-label="…" tabindex="0">` (dengan `</section>` penutup yang benar) → html-validate **0 problems** |
| 2 | Low (a11y/UX) | **Live region berbunyi saat load** ("Net cash out $1,230.54…" langsung diumumkan sebelum user melakukan apa pun) | `#live` terisi di render pertama | `announce()` melewati render pertama (`_liveSkip`); sekarang `#live` kosong saat load, baru bicara setelah input |
| 3 | Low (robustness) | Parsing depth (`BigInt(sqrtPriceX96)`, `activeLiquidity`) di luar try — satu token rusak bisa menggagalkan seluruh `load()` → halaman error | kode `load()` | try/catch per leg; gagal → `depth = null` (kolom tampil `—`/`hub`) tanpa mengganggu leg lain |
| 4 | Low (submission) | **Tidak ada Open Graph / Twitter card** — link yang dikirim ke Telegram/X (form submission) tampil polos tanpa judul/deskripsi | tidak ada `og:*` | Tambah `og:type`, `og:title`, `og:description`, `og:url`, `twitter:card`, `twitter:title`, `twitter:description` |
| 5 | Low (copy) | Footnote tabel belum menyebut rasio mcap 7–19× (baru di Method) | HTML | Footnote disamakan: "not market cap, which runs 7–19× deeper than the pool" |

## Hasil verifikasi pass 6

| Cek | Hasil |
|---|---|
| html-validate 9 | **0 problems** (dari 3 error) |
| WCAG 1.4.12 text spacing (line-height 1.5, letter-spacing .12em, word-spacing .16em, p margin 2em) | overflow horizontal **−10** (tidak ada) ✓ |
| Zoom 200% (viewport 720 @2x) | `scrollWidth 710 = innerWidth 710` ✓ |
| Live region | kosong saat load ✓ → setelah input `7.5`: "Net cash out $2,226.29, 98.24% of $2,266.08 for 7.5 mYIELD." ✓ |
| KPI setelah input 7.5 | nominal $2,266.08 · fee $35.14 (1.55%) · impact $4.65 ✓ |
| axe-core 4.10 (CSP bypass khusus audit) | **0 violations** ✓ |
| CSP aktif normal | halaman render 12 baris, px `$301.98`, fonts OK, tanpa `.err` ✓ |
| Dump DOM | 27 `<tr>`, 2 `<section class="core">`, `#live` kosong, tanpa error ✓ |
| Observasi | Satu sesi browser lambat (>6 dtk) → belum render saat dicek; dump-dom & retry membuktikan load normal (API latency, bukan bug). Tidak ada perubahan kode |

---

# Pass 7–11 — 24 Dec 2026, ~06:10–06:35 UTC (5 pass lanjutan, target: bersih)

## Pass 7 — Aritmetika DOM vs model

Parse ulang tabel yang **sudah dirender** (dump-dom), hitung ulang tiap baris dari nol:
`impact = val²/(2·depth)`, `net = val − fee − impact`, jumlahkan vs `<tfoot>`.

| Cek | Hasil |
|---|---|
| 12 baris: impact & net cocok rumus | **0 mismatch** (toleransi $0.02) |
| Σ value / fee / impact / net vs tfoot | $1,250.18 vs $1,250.19 · $19.39 = $19.39 · $1.42 vs $1.41 · $1,229.40 vs ≈$1,229.39 (pembulatan) ✓ |
| Bobot baris vs nilai | ratio 0.998–1.002 (pembulatan 1 desimal) ✓ |
| **Temuan** | `<tfoot>` menulis "**100%**" hardcode padahal Σ bobot tampil 99.8–99.9% (API 9994 bps) → **fix**: dihitung dari `weightBps` (`wSum.toFixed(1)` → 99.9%/100.0% ikut snapshot) |

## Pass 8 — Mode gagal lanjutan (font, JS mati, semua jaringan mati)

| Uji | Hasil |
|---|---|
| Font CDN diblokir (fonts.googleapis + gstatic) | 12 baris render · overflow −10 · h1 88px · fallback stack `Geist, system-ui, -apple-system, "Segoe UI"` ✓ tanpa ubah kode |
| JavaScript dimatikan | `<noscript>` muncul: "This desk reads api.montramarkets.xyz and needs JavaScript." ✓ |
| API + RPC diblokir | `.err` "Could not load api.montramarkets.xyz — Failed to fetch" · tbody "The API could not be reached. Reload to try again." · status `unavailable` · placeholder kosong ✓ |

## Pass 9 — Audit statis keamanan & integritas kode

| Cek | Hasil |
|---|---|
| `on*=` inline handler / `<script>` inline / `eval` / `document.write` / `new Function` | 0 / 0 / 0 / 0 / 0 ✓ |
| `innerHTML` sink (12) | semua string dari API lewat `esc()`; sisanya angka/boolean/statis ✓ |
| localStorage / cookie / console selain `console.error` | tidak ada ✓ |
| ID duplikat · `aria-describedby` & `label[for]` resolve · kurung CSS seimbang | 0 · semua ada · 199 `{` = 199 `}` ✓ |
| URL eksternal di JS | hanya api + rpc Montra ✓ |
| **Temuan** | `og:url` diisi domain placeholder `https://montra-myield-exit.vercel.app/` yang **belum ada** → **dihapus** (og:url opsional; isi saat deploy) |

## Pass 10 — Aksesibilitas dalam (tab order, kontras baru, reduced motion)

| Cek | Hasil |
|---|---|
| Tab order | skip → brand → Desk → Batch exit → MYX mirror → Method → CTA nav → CTA hero ×2 → region tabel → input → 5 preset ✓ logis |
| Kontras elemen baru | `.empty` 5.34–5.44 · `.err` 6.65 · `.kpi.net small` 10.37–11.58 · lime di tint 15.39 · `#live` 16.41 — semua ≥ 4.5 ✓ |
| `prefers-reduced-motion: reduce` | `animationName` hero-copy & hero-card = **none** ✓ |
| axe-core @390 (mobile) | **0 violations** ✓ |

## Pass 11 — Regresi penuh terakhir

| Cek | Hasil |
|---|---|
| Sweep lebar 320/375/390/480/640/768/1024/1280/1440/1920 | semua 0 overflow (desktop −10 = scrollbar) ✓ |
| axe-core @1440 | **0 violations** ✓ |
| html-validate 9 | exit 0 (0 problems) ✓ |
| Request / transfer | 18 request · 34 KB ✓ |
| Edge case input `-1`, `0`, `0.0001`, `4.15`, `1e9`, kosong | net tidak pernah negatif · 0 sel negatif · empty-state utk ≤0 ✓ |
| Dump DOM | 27 `<tr>` · tanpa `.err` · `#live` kosong saat load · `og:url` hilang · tfoot dinamis ✓ |

## Ringkasan 11 pass

**Critical/High yang ditemukan & diperbaiki (total 6):**
1. P2 — "24h change" salah definisi (5 jam, bukan 24 jam) → pakai `history` terdekat `readAt−24h`.
2. P3 — depth = market cap (19× terlalu dalam) → depth = `L÷√P` dari state live (`activeLiquidity`, `sqrtPriceX96`).
3. P3 — dua basis NAV di satu halaman (sale vs marked) → satu basis marked, sale di sebelahnya.
4. P3 — `findMyx()` bikin klaim "Live on-chain" tak terverifikasi + 7 request → dihapus.
5. P4 — **satuan HYPE vs USD salah 68×** (NAV $4.39 padahal $301; "18× supply" padahal 0.27×) → pakai `unitUsd`.
6. P5 — tanpa CSP → meta CSP ketat + referrer policy.

**Medium/Low yang dibersihkan:** axe a11y (live region, scrollable-region-focusable, skip target), 320px strip, kode mati, `buy`/`sell` fee route, KNTQ depth palsu, Method copy klaim mcap, 30-menit slice, stamp readAt, fallback supply '186', html-validate (doctype, section), footer weight hardcode, og:url placeholder, og tags, text-spacing, zoom 200%.

**Status: BERSIH** — axe 0 (1440 & 390), html-validate 0, semua sweep overflow 0, aritmetika 12 baris cocok rumus & total, semua mode gagal (API/RPC/staking/font/JS-off) memberi pesan jelas, CSP aktif, satuan & angka terverifikasi ke dua sumber independen (API `unitUsd` + RPC + trade on-chain).

**Sisa yang disengaja (bukan cacat):** kartu NAV hero (berisi data kontrak), pembulatan ±$0.01 per baris, tanggal footer ISO manual, MYX belum di-mint (status "pending mint"), ENTRY.md: Telegram + Links placeholder, model impact CPMM orde-1 (divalidasi vs trade nyata), ukuran woff2 tak terukur dari browser.

---

# Pass 12–16 — 24 Dec 2026, ~06:40–07:05 UTC (5 pass dalam, target: tuntas)

## Pass 12 — Performa & stabilitas layout (CLS, long task, anchor)

| Cek | Hasil |
|---|---|
| CLS (PerformanceObserver buffered) | **0** — tidak ada layout shift |
| Long tasks | **0** (0 ms) · 622 DOM node · DCL 103 ms · load 273 ms · 34 KB |
| Anchor nav `#batch` (smooth dimatikan) | scrollY 3470 → headingTop **104px** = `scroll-padding-top`; nav bottom 70 → tidak tertutup ✓ |
| Catatan environment | Di harness headless ini animasi smooth-scroll tidak dipompa (scrollY tetap 0); di browser nyata normal, dan `prefers-reduced-motion` memaksa `auto` |
| 320px + nilai `1e9` | overflow 0 · kartu KPI muat dalam 303px · tabel 1242px scroll dalam region ✓ |
| Temuan | — (tidak ada perubahan kode) |

## Pass 13 — Verifikasi depth sumber ketiga & field fallback

| Cek | Hasil |
|---|---|
| depth `live` vs depth dari `/api/tokens/{t}/liquidity` (jam terakhir) | **0.00% beda di 11 leg** ✓ |
| `leavingSince` | null di semua leg (tidak ada rotasi aktif) |
| `targetBps` / `targetBy` | ada (target rebalance dinamis), tidak ditampilkan — bukan cacat |
| Σ `weightBps` | 9995 → tfoot dinamis 100.0% ✓ |
| Temuan | — |

## Pass 14 — Ketahanan terhadap drift bentuk API (payload dirusak sengaja)

| Skenario | Sebelum | Sesudah |
|---|---|---|
| `value.marked` hilang | **"24h −NaN%"** | fallback ke `value.sale`, guard `isFinite` → `24h −5.94%` ✓ |
| `staking.unitUsd` + `quote.usd` hilang | **px $0.0000, KPI "∞ mYIELD × NAV"** | `throw new Error('USD price unavailable')` → error state bersih ✓ |
| `holdings[].route` hilang | impact **$0.00** diam-diam (depth `—`) | depth dihitung untuk semua route non-hub → impact $1.63, depth $61,383 ✓ |
| `holdings: []` | tabel kosong + "Total 0 tokens 0.0%" | `throw new Error('No holdings returned')` → error state ✓ |
| Pulih normal | — | 12 baris, tanpa error ✓ |

## Pass 15 — Interaksi & state machine

| Cek | Hasil |
|---|---|
| Ketik cepat 1→12→1.5→2.75→7.5 | nilai akhir 7.5 benar; live region satu kali: "Net cash out $2,232.15, 98.24% of $2,272.08 for 7.5 mYIELD." ✓ |
| Klik preset "10 shares" | amt=10 · chip `on` · `aria-pressed=true` · live update ✓ |
| Ketik nilai = preset 1 prize | chip "1 prize · $1,250" otomatis nyala ✓ |
| `load()` dipanggil 2× bersamaan | 12 baris · 5 preset · 4 kartu KPI · tanpa `.err` (tidak ada duplikasi) ✓ |

## Pass 16 — Regresi akhir

| Cek | Hasil |
|---|---|
| html-validate 9 | exit 0 |
| axe-core @1440 & @390 | **0 violations** keduanya ✓ |
| Sweep 320/360/390/480/768/1024/1440/1920 | semua 0 (desktop −10 scrollbar) ✓ |
| Dump DOM | 27 `<tr>` · tanpa `.err` · px `$303.0106` · 24h −5.84% · sale $302.81 · KPI $1,251.43 / fee $19.43 (1.55%) / impact $1.41 / net $1,230.59 (98.33%) · tfoot cocok jumlah · why 50 shares / 4.13 mYIELD ✓ |

## Ringkasan pass 12–16

**Temuan yang diperbaiki:** 4 bug resilience API drift (NaN 24h, ÷0 saat harga USD hilang, impact hilang diam-diam saat `route` absen, holdings kosong tanpa pesan). Semua Low-Med, tak ada Critical/High baru.

**Status: BERSIH** — 16 pass total: axe 0 (1440 & 390), html-validate 0, sweep 0 overflow, CLS 0, 0 long task, aritmetika cocok, depth terverifikasi 3 sumber, semua mode gagal & payload rusak tertangani dengan pesan jelas.

---

# Pass 17–22 — 24 Dec 2026, ~07:10–07:45 UTC (sampai 5× lolos berturut-turut)

## Pass 17 — Static integrity (temuan 1, difix)

| Cek | Hasil |
|---|---|
| Kelas CSS tak terpakai / fungsi JS tak terpakai / ID ref JS / anchor target | 0 / 0 / semua ada / semua ada ✓ |
| Title 49 char · desc 124 char · charset · viewport · og tags · link rel | ✓ |
| **Temuan** | 2 `style="…"` di template JS (lebar bar) memaksa CSP `style-src 'unsafe-inline'`; skala bar tabel `/20` vs mirror `/16` tidak konsisten |
| **Fix** | `data-w` + `el.style.width` via CSSOM; skala disamakan (`/20`); CSP `style-src 'self' https://fonts.googleapis.com` (tanpa unsafe-inline) → render ulang OK: bar 72% / 66.7% / 61.15%, font tetap load, 0 error |

## Pass 18 — ✅ LOLOS #1 (data-claims)
- `/api/holidays`: `startsAt` 18 Dec 00:00 UTC, `endsAt` **25 Dec 00:00 UTC** ✓ · pools trade 5000 + launch 5000 + composites 5000 = **$15,000** ✓
- Docs redeeming: "no fee to redeem", "nobody can pause it", "redeeming in kind can't be paused" ✓ cocok dengan copy
- 24h −5.53% cocok hitung independen (`history` `readAt−24h`, `marked`) ✓ · 12 leg ✓ · Σ weightBps 9992 (tfoot dinamis 99.9%) ✓
- $15,000 ÷ unitUsd = 49.5 shares = **0.266×** supply → tampil 49–50 / 0.27× ✓ · $1,250 → 4.13 mYIELD ✓
- mcap ÷ depth 7.4–19.0× → copy "7–19×" ✓ · fee tier 1/2/3/5% launch + hub 0.3% ✓

## Pass 19 — ✅ LOLOS #2 (behavior)
- Load: 12 baris · live kosong · preset "1 prize" nyala · bar 72%/66.7% ✓
- Edge `-3 / 0 / 0.0001 / 4.13 / 1e9 / ''`: tidak pernah net negatif, ≤0 → empty-state ✓
- Preset "10 shares": amt=10 · chip on · live "Net cash out $2,972.86, 98.18% of $3,028.11 for 10 mYIELD." ✓
- API+RPC diblokir → `.err` + tbody pesan + status `unavailable` ✓ → reload → pulih 12 baris ✓

## Pass 20 — ✅ LOLOS #3 (a11y/semantik)
- Heading outline H1 → H2×5 → H3×4 ✓ · **axe 0 @1440 & @390** ✓
- Kontras terhitung (alpha-composited): min `.kpi.net small` 6.96, `.facts dt` 7.59, `.fine` 7.97, `.kpi .k` 8.12, `.plan` 8.53, `.tag` 9.33, `.sub` 10.58, `#legs td` 13.32 — semua ≥ 4.5 ✓
- reduced-motion → `animationName: none`, `scroll-behavior: auto` ✓ · text-spacing overflow −10 ✓ · 720/390 overflow 0 ✓

## Pass 21 — ✅ LOLOS #4 (visual)
- Tangkapan 1440 (hero+why, desk+ledger, mirror+method) direview: **CLEAN** — bar monoton, kolom rata kanan, tidak ada truncate/overlap, satuan benar, angka konsisten (Σ value = nominal, Σ fee = KPI, impact = val²/2depth, net = val−fee−impact) ✓

## Pass 22 — ✅ LOLOS #5 (regresi akhir)
- html-validate **0** · axe **0 @1440 & @390** · sweep 320→1920 semua 0 (desktop −10 scrollbar) ✓
- Dump DOM: 12 baris, 0 mismatch aritmetika, 27 `<tr>`, tanpa `.err`, 24 `data-w` bar, 0 `style=` di sumber HTML, tfoot 99.9% cocok jumlah ✓

## Kesimpulan

**5 pass berturut-turut lolos tanpa temuan** (Pass 18–22) setelah 1 temuan terakhir di Pass 17 difix.
Total 22 pass: 7 temuan Critical/High + puluhan Medium/Low, semuanya diperbaiki dan diregresi.

---

# Pass 23–24 — 24 Dec 2026, ~08:00 UTC (audit setelah humanizer)

Fokus: memeriksa ulang seluruh copy setelah rewrite humanizer, klaim vs status sebenarnya, panjang meta, panjang field ENTRY, dan regresi teknis.

## Pass 23 — humanisasi copy (bukan audit)

Rewritten: `index.html` prose + meta/og/twitter, string UI `app.js`, `ENTRY.md` EN + ID.
Tell yang dibuang: "not a click" (not-X-but-Y), "actually", 12 em dash prosa (+1 di ENTRY), triad slogan hero, stamp fragmen, panah `→` di why-sub, heading dash.
Data ikut diperbaiki: fee ENTRY.md kembali ke 1.55% (edit pass 3 sempat hilang), label panjang field dihitung ulang.

## Pass 24 — audit penuh setelah rewrite

| # | Sev | Temuan | Bukti | Fix |
|---|---|---|---|---|
| 1 | **Med (klaim palsu)** | Hero sub hasil humanizer menulis "a composite **you can hold and trade**", meta desc "a mirror composite **you can trade**", og desc sama — padahal MYX **pending mint** (mirror status `pending mint · recipe below`). Kontradiksi di halaman sendiri. | index.html baris hero sub & meta | Hero sub → "We wrote the same twelve legs into a **composite recipe (MYX, pending mint)** and built the desk…"; meta/og → "a composite recipe that mirrors its twelve legs"; mirror sub → "**Once minted**, one share carries the same value…". `ENTRY.md` field EN & ID + one-liner juga ("once minted" / "setelah di-mint"), panjang dihitung ulang: 788/800 & 786/800 |
| 2 | Low | Hero sub "no pool, **no price**, no exit" bertabrakan dengan kartu hero yang menampilkan "NAV per share $299". | copy | Diganti jadi "no pool to sell into: its contract refuses transfers." |

### Verifikasi pass 24

| Cek | Hasil |
|---|---|
| html-validate 9 | exit 0 |
| axe-core @1440 & @390 | **0 violations** keduanya |
| Sweep 320→1920 | semua 0 (desktop −10 scrollbar) |
| Dump DOM | 12 baris · **0 mismatch** aritmetika · 27 `<tr>` · tanpa `.err` · hero copy baru render · mirror "pending mint" |
| Hero sub di 390 | `scrollWidth <= clientWidth` ✓ |
| Tell scan | em dash prosa 0 · double space 0 · not-but 0 · kata AI 0 |
| Kelas CSS | 0 unused (`.hl` tetap dipakai 2×) |
| ENTRY.md | 0 em dash · field 179 / 788 / 786 char, label sesuai |

---

# Pass 25 — Full audit (24 Dec 2026, ~08:20 UTC, setelah humanizer)

Battery lengkap, satu pass, semua dimensi.

| Dimensi | Hasil |
|---|---|
| Statis | html-validate **0** · inline `on*` 0 · inline `<script>` 0 · eval 0 · `style=` 0 · unused CSS 0 · unused JS 0 · id refs & anchor semua ada · dup id 0 · CSP aktif tanpa `unsafe-inline` · 1 link eksternal `rel=noreferrer` · em dash prosa cuma 5 simbol nilai-kosong UI |
| Data vs API (independen Python) | px `$299.1708` = unitUsd 299.17 ✓ · 24h **−5.50%** cocok `history` ✓ · nominal $1,250.53 · fee $19.66 (1.57%) · impact $1.44 · net **$1,229.44 (98.31%)** cocok bulat · 12 leg, Σ weight 9995 ✓ · $15,000 = 50.14 shares = 0.270× supply ✓ · holidays end 25 Dec 00:00 UTC, pools 5000×3 ✓ · docs "no fee to redeem" ✓ |
| DOM aritmetika | 12 baris: impact = val²/(2·depth), net = val−fee−imp → **0 mismatch** · tfoot cocok jumlah |
| a11y | **axe 0 @1440** & **axe 0 @390** · heading H1→H2×5→H3×4 · Tab pertama → skip link (top 14, outline solid) |
| Responsif | 320/360/390/480/640/768/1024/1280/1440/1920 semua 0 overflow (desktop −10 scrollbar) |
| Dinamis | CLS **0** · edge `-3/0/0.0001/4.18/1e9/''` net tak pernah negatif · reduced-motion animation none, scroll auto · text-spacing overflow −10 |
| Drift API | `value.marked` hilang → 24h valid · `unitUsd`+`quote.usd` hilang → error state bersih · pulih 12 baris |
| Font CDN diblokir | 12 baris render, overflow 0, fallback system-ui, tanpa error |
| Visual | Screenshot 1440 direview: hero & desk **CLEAN** (tanpa overlap/truncate/wrap aneh). Catatan: vision salah baca "4.18" jadi "418"; DOM mengonfirmasi teks benar `4.18 mYIELD` |

**Temuan: 0.** Status bersih setelah rewrite humanizer.

---

# Pass 26 — 24 Dec 2026, ~08:35 UTC (build hop-path + wallet check)

Diperiksa build yg masuk 08:11–08:19 UTC: fee = jumlah hop (`route[]` sekuensial, 2-hop utk MONTRA/BLOB, total 1.82% blended), cek saldo wallet via RPC `balanceOf`, target drift, scroll hint, `batch-cap-pct` dinamis, fix refresh/focus/eta/syncUrl/clipboard.

## Temuan & fix (semua Low)
| Temuan | Fix |
|---|---|
| `→11.4%` drift tag di 11/12 kartu, kriptik, ambang 0.10pp | jadi `target 11.4%` (title "Rebalance target weight"), ambang ≥1pp → 6 kartu, semua muat di kartu |
| Flash "Copied 12" | "Copied 12 addresses" |
| Placeholder wallet "0x… check wallet mYIELD balance" | "Paste a wallet address to read its mYIELD" |
| Flash "Bad 0x" / "RPC err" / "Set amount" | "Invalid address" / "RPC error" / "Set an amount first" |
| mode-note: `). redeemForHype is a 1-tx alternative…` | "The guardian's redeemForHype is a one-transaction alternative and can be paused." |
| Batch note `impact $1.68 → $1.68` (no saving) | arrow + "(saves $X)" hanya kalau saved ≥ $0.01; selain itu `impact $X.` |
| Wallet Check saldo > 0 belum terverifikasi | **Terverifikasi** dgn holder nyata `0x0c6d…0b18` (0.014585 mYIELD): "Loaded 0.0146 mYIELD from 0x0c6d…0b18.", input → 0.0146, KPI $4.19 |
| `og:image` relatif | *deploy-time*: jadikan absolut `https://<domain>/og.png` |

## Verifikasi pasca-fix
html-validate **0** · axe **0 @1440 & @390** · sweep 320→1920 0 overflow · drift tag fit di kartu · `verify.py` cocok app (NAV $291.32, fee 1.82%, 1 prize net 98.04%) · humanizer scan 0 tell.
