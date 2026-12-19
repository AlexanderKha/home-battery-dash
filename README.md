# Home Battery Buyer's Dashboard (Sydney, AU)

A static, no-build dashboard for comparing home batteries sold in Australia: price after the federal
Cheaper Home Batteries rebate, capacity, expandability, power, blackout switchover, warranty and more.

**Pricing:** each battery has a retail (hardware-only) price and a ball-park installed price. You choose which to compare, and toggle the federal Cheaper Home Batteries rebate on or off (tiered rules and STC values are editable).

**Features:** filters (price, capacity, expandability, power, warranty, chemistry, architecture, backup type,
mounting, country, UPS-like switchover, 3-phase), sorting, card and table views, side-by-side comparison
of up to 4 batteries with "best" highlighting and a shareable link, a personal shortlist and notes
(saved in your browser), editable rebate assumptions, and a buyer's guide that explains what the specs mean in practice.

## Editing the data
All battery data lives in [`data/batteries.js`](data/batteries.js). Conventions are documented at the top of the file.
`base.retailAUD` is hardware only; `base.installedAUD` is installed before the rebate. Both are indicative ranges. Each entry has a `confidence` flag, so verify
low-confidence entries against current datasheets and quotes.

## Review sources
Review links per battery live in [`data/reviews.js`](data/reviews.js). Each link is labelled by type (expert, owners, hands-on, lab test, comparison, news, alert). A battery's **review coverage** is the number of different publishers with expert, owner, hands-on or lab reviews (3+ well reviewed, 2 some, 0–1 thin).

## Run locally
Open `index.html` in a browser (no server needed), or run `npx serve .`.

## Publish with GitHub Pages
Repo → **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main` / `(root)` → Save.
The site will be at `https://<user>.github.io/home-battery-dash/`.
