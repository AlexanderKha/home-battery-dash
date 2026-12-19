/*
 * Review sources per battery
 * --------------------------
 * Each battery id (see batteries.js) maps to a list of review links.
 *   source: publisher key (see REVIEW_SOURCES below)
 *   type:   "expert"     independent expert review of the brand/product
 *           "owners"     owner ratings / real-owner stories
 *           "hands-on"   reviewer installed/used it
 *           "test"       lab testing (may cover older models)
 *           "comparison" multi-brand guide or ranking
 *           "news"       launch / company news
 *           "alert"      recall, administration or safety notice
 *   note:   optional caveat shown next to the link
 *
 * Coverage rating = number of DIFFERENT publishers with an expert, owners,
 * hands-on or test link: 3+ = well reviewed, 2 = some, 0–1 = thin.
 *
 * Links checked December 2026. SolarQuotes blocks automated checks, so its
 * links were confirmed via search results instead.
 */
window.REVIEW_SOURCES = {
  "CHOICE": { kind: "Independent consumer group", note: "Member-funded, no advertising. Battery trial covers older models." },
  "Battery Test Centre": { kind: "Independent lab (ARENA-funded)", note: "Multi-year cycling tests in Canberra. Mostly older models." },
  "SolarQuotes": { kind: "Expert + owner reviews", note: "Detailed and often critical. Earns from installer referrals." },
  "Solar Choice": { kind: "Expert scorecard + verified owner reviews", note: "Scores warranty, price, features, trust and reviews. Earns from installer referrals." },
  "Energy Matters": { kind: "Expert reviews & guides", note: "Useful specs and comparisons. Also a lead-generation business." },
  "Gridly": { kind: "Comparison guide", note: "Commercial comparison site; some pages contain inconsistencies." },
  "pv magazine": { kind: "Industry news", note: "Trade news, not reviews." },
  "ACCC": { kind: "Regulator", note: "Official product safety recalls." }
};

window.REVIEWS = {
  "tesla-pw3": [
    { source: "Solar Choice", type: "expert", title: "Tesla Powerwall: independent review", url: "https://www.solarchoice.net.au/products/batteries/tesla-powerwall-review/" },
    { source: "Energy Matters", type: "expert", title: "Tesla Powerwall 3 review", url: "https://energymatters.com.au/tesla-powerwall-3-review" },
    { source: "SolarQuotes", type: "hands-on", title: "The pleasures & sorrows of the Powerwall: an installer's perspective", url: "https://www.solarquotes.com.au/blog/tesla-powerwall-installer-perspective/" },
    { source: "SolarQuotes", type: "owners", title: "Joe's warranty tussle with his Powerwall", url: "https://www.solarquotes.com.au/blog/powerwall-warranty-problems/", note: "Refurbished replacement with lower capacity (Powerwall 2)." },
    { source: "CHOICE", type: "test", title: "Solar battery trial (Tesla, LG Chem and more)", url: "https://www.choice.com.au/home-improvement/energy-saving/solar/articles/solar-battery-trial", note: "Older Powerwall models." },
    { source: "Gridly", type: "comparison", title: "Tesla Powerwall 3 review (Australia 2026)", url: "https://www.gridly.com.au/blog/tesla-powerwall-3-review-australia" }
  ],
  "sigen-sigenstor": [
    { source: "SolarQuotes", type: "expert", title: "Sigenergy battery reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/sigenergy-review.html", note: "Includes owner ratings; covers the 2025 melted-plug issue." },
    { source: "Solar Choice", type: "expert", title: "Sigenergy: independent review", url: "https://www.solarchoice.net.au/products/batteries/sigenergy-review/" },
    { source: "Energy Matters", type: "comparison", title: "Sigenergy vs iStore solar batteries", url: "https://www.energymatters.com.au/renewable-news/sigenergy-vs-istore-solar-batteries/" },
    { source: "SolarQuotes", type: "comparison", title: "Installer's Choice Awards 2026 (Sigenergy gold)", url: "https://www.solarquotes.com.au/blog/best-home-battery-in-australia-2026/" },
    { source: "Gridly", type: "comparison", title: "Sigenergy review Australia 2026", url: "https://www.gridly.com.au/blog/sigenergy-review-australia" },
    { source: "ACCC", type: "alert", title: "Recall: SigenStor EC 8/10/12 kW SP energy controllers", url: "https://www.productsafety.gov.au/search-consumer-product-recalls/sigenstor-ec-80100120kw-sp-au-energy-controllers" }
  ],
  "sungrow-sbr": [
    { source: "Solar Choice", type: "expert", title: "Sungrow battery: analysis & review", url: "https://www.solarchoice.net.au/products/batteries/sungrow-review/" },
    { source: "SolarQuotes", type: "hands-on", title: "Is the budget Sungrow battery any good? I installed one", url: "https://www.solarquotes.com.au/blog/sungrow-battery-home-installation/" },
    { source: "SolarQuotes", type: "expert", title: "Deep dive into the Sungrow battery warranty", url: "https://www.solarquotes.com.au/blog/sungrow-battery-warranty/", note: "Flags heat-related warranty wording." },
    { source: "Energy Matters", type: "comparison", title: "BYD, Alpha ESS, Sungrow, GoodWe & Redback: which suits which home?", url: "https://www.energymatters.com.au/renewable-news/byd-alpha-ess-sungrow-goodwe-redback-which-battery-brand-suits-which-home/" },
    { source: "Gridly", type: "comparison", title: "Sungrow SBR096 listing", url: "https://www.gridly.com.au/home-batteries/sungrow-sbr-9-6" }
  ],
  "sungrow-sbh": [
    { source: "Solar Choice", type: "expert", title: "Sungrow battery: analysis & review", url: "https://www.solarchoice.net.au/products/batteries/sungrow-review/", note: "Brand-level review." },
    { source: "SolarQuotes", type: "expert", title: "Deep dive into the Sungrow battery warranty", url: "https://www.solarquotes.com.au/blog/sungrow-battery-warranty/", note: "Brand warranty; written for SBR." },
    { source: "SolarQuotes", type: "news", title: "Sungrow shows off new solar gear for Australia", url: "https://www.solarquotes.com.au/blog/sungrow-battery-inverter-australia-mb2916/" },
    { source: "Energy Matters", type: "comparison", title: "BYD, Alpha ESS, Sungrow, GoodWe & Redback: which suits which home?", url: "https://www.energymatters.com.au/renewable-news/byd-alpha-ess-sungrow-goodwe-redback-which-battery-brand-suits-which-home/" }
  ],
  "byd-hvm": [
    { source: "Solar Choice", type: "expert", title: "BYD battery: independent review", url: "https://www.solarchoice.net.au/products/batteries/byd-review/", note: "Scores 3.1/5; notes no built-in fire suppression." },
    { source: "SolarQuotes", type: "test", title: "Battery test results: BYD B-Box wins", url: "https://www.solarquotes.com.au/blog/battery-testing-update/", note: "Battery Test Centre data; older B-Box model." },
    { source: "CHOICE", type: "test", title: "Solar battery trial", url: "https://www.choice.com.au/home-improvement/energy-saving/solar/articles/solar-battery-trial", note: "Older BYD B-Box; one unit replaced during trial." },
    { source: "Energy Matters", type: "comparison", title: "BYD, Alpha ESS, Sungrow, GoodWe & Redback: which suits which home?", url: "https://www.energymatters.com.au/renewable-news/byd-alpha-ess-sungrow-goodwe-redback-which-battery-brand-suits-which-home/" }
  ],
  "enphase-5p": [
    { source: "SolarQuotes", type: "expert", title: "Enphase battery reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/enphase-energy-review.html", note: "Includes owner ratings." },
    { source: "Solar Choice", type: "expert", title: "Enphase battery: independent review", url: "https://www.solarchoice.net.au/products/batteries/enphase-review/", note: "Scores 4.3/5; top of the 2026 scorecard but pricey." },
    { source: "Energy Matters", type: "expert", title: "Enphase IQ Battery 5P review", url: "https://www.energymatters.com.au/enphase/enphase-iq-battery-5p-review/" }
  ],
  "alpha-g3": [
    { source: "Solar Choice", type: "expert", title: "Alpha ESS: independent review", url: "https://www.solarchoice.net.au/products/batteries/alpha-ess-review/" },
    { source: "SolarQuotes", type: "owners", title: "Alpha ESS: an unforgettable installation experience", url: "https://www.solarquotes.com.au/blog/alpha-ess-battery-review-2/" },
    { source: "SolarQuotes", type: "owners", title: "AlphaESS battery: a warranty struggle", url: "https://www.solarquotes.com.au/blog/alphaess-battery-warranty/" },
    { source: "Energy Matters", type: "comparison", title: "BYD, Alpha ESS, Sungrow, GoodWe & Redback: which suits which home?", url: "https://www.energymatters.com.au/renewable-news/byd-alpha-ess-sungrow-goodwe-redback-which-battery-brand-suits-which-home/" }
  ],
  "lg-resu-prime": [
    { source: "SolarQuotes", type: "expert", title: "LG Chem battery reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/lg-chem-review.html", note: "Includes owner ratings." },
    { source: "Solar Choice", type: "expert", title: "LG Energy Solution battery: independent review", url: "https://www.solarchoice.net.au/products/batteries/lg-review/" },
    { source: "CHOICE", type: "test", title: "Solar battery trial", url: "https://www.choice.com.au/home-improvement/energy-saving/solar/articles/solar-battery-trial", note: "Older LG Chem models." }
  ],
  "huawei-luna": [
    { source: "SolarQuotes", type: "hands-on", title: "Huawei Luna2000 battery review", url: "https://solarquotes.com.au/blog/huawei-luna2000-battery-review", note: "2021 review of the earlier S0." },
    { source: "SolarQuotes", type: "owners", title: "Huawei battery reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/huawei-review.html", note: "Notes Huawei-branded sales in AU ended Feb 2024." },
    { source: "Solar Choice", type: "expert", title: "Huawei battery: independent review", url: "https://www.solarchoice.net.au/products/batteries/Huawei-Battery-review" }
  ],
  "solaredge-home": [
    { source: "SolarQuotes", type: "expert", title: "The SolarEdge Home Battery: an okay battery for an okay world", url: "https://www.solarquotes.com.au/blog/solaredge-home-battery-review/" },
    { source: "SolarQuotes", type: "owners", title: "SolarEdge battery reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/solaredge-review.html" },
    { source: "Solar Choice", type: "expert", title: "SolarEdge battery: independent review", url: "https://www.solarchoice.net.au/products/batteries/solaredge-review/" }
  ],
  "fronius-reserva": [
    { source: "SolarQuotes", type: "expert", title: "Fronius battery reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/fronius-review.html" },
    { source: "Solar Choice", type: "expert", title: "Fronius battery: independent review", url: "https://www.solarchoice.net.au/products/batteries/fronius-review/" },
    { source: "Energy Matters", type: "expert", title: "Fronius emergency/backup power review", url: "https://www.energymatters.com.au/fronius/backup-power-supply-review/", note: "Reports 60–90 s Full Backup changeover." }
  ],
  "foxess-ep": [
    { source: "SolarQuotes", type: "expert", title: "Fox ESS battery reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/fox-ess-review.html", note: "Mixed; installer warns against buying cheapest systems." },
    { source: "Solar Choice", type: "expert", title: "Fox ESS: independent review", url: "https://www.solarchoice.net.au/products/batteries/fox-ess-review/" },
    { source: "Energy Matters", type: "expert", title: "Fox ESS EP11 high-voltage battery review", url: "https://www.energymatters.com.au/fox-ess/fox-ess-ep11-high-voltage-battery-review/" }
  ],
  "goodwe-lynx-f": [
    { source: "SolarQuotes", type: "expert", title: "GoodWe battery reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/goodwe-review.html", note: "Mostly 5-star owner reviews." },
    { source: "Solar Choice", type: "expert", title: "GoodWe: independent review", url: "https://www.solarchoice.net.au/products/batteries/goodwe-review/", note: "GoodWe tops the Solar Choice 2026 scorecard." },
    { source: "Energy Matters", type: "comparison", title: "BYD, Alpha ESS, Sungrow, GoodWe & Redback: which suits which home?", url: "https://www.energymatters.com.au/renewable-news/byd-alpha-ess-sungrow-goodwe-redback-which-battery-brand-suits-which-home/" }
  ],
  "ecoflow-powerocean": [
    { source: "SolarQuotes", type: "expert", title: "EcoFlow battery reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/ecoflow-review.html", note: "No verdict yet ('new product'); only a couple of owner ratings." },
    { source: "SolarQuotes", type: "news", title: "EcoFlow readies for Australian home battery market", url: "https://www.solarquotes.com.au/blog/ecoflow-batteries-australia-mb3343/", note: "Notes inconsistent product listings." }
  ],
  "franklin-apower": [
    { source: "SolarQuotes", type: "expert", title: "FranklinWH battery reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/franklinwh-review.html", note: "Customer reviews generally positive." },
    { source: "Solar Choice", type: "expert", title: "FranklinWH: independent review", url: "https://www.solarchoice.net.au/products/batteries/franklinwh-review/" },
    { source: "Gridly", type: "comparison", title: "FranklinWH aPower", url: "https://www.gridly.com.au/home-batteries/franklinwh-apower", note: "Older 13.6 kWh model; page contradicts itself on specs." },
    { source: "pv magazine", type: "news", title: "FranklinWH introduces 15 kWh aPower in AU/NZ", url: "https://www.pv-magazine-australia.com/press-releases/franklinwh-introduces-enhanced-15-kwh-apower-in-australia-and-new-zealand/" }
  ],
  "redback": [
    { source: "SolarQuotes", type: "expert", title: "Redback Technologies reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/redback-technologies-review.html" },
    { source: "Energy Matters", type: "comparison", title: "BYD, Alpha ESS, Sungrow, GoodWe & Redback: which suits which home?", url: "https://www.energymatters.com.au/renewable-news/byd-alpha-ess-sungrow-goodwe-redback-which-battery-brand-suits-which-home/" },
    { source: "pv magazine", type: "news", title: "Redback reveals next-gen home battery range", url: "https://www.pv-magazine-australia.com/2024/10/16/redback-reveals-next-gen-home-battery-and-inverter-range/" }
  ],
  "sonnen-evo": [
    { source: "SolarQuotes", type: "expert", title: "sonnen battery reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/sonnen-review.html", note: "Critical of price and AU support." },
    { source: "Energy Matters", type: "expert", title: "sonnenBatterie Evo review", url: "https://www.energymatters.com.au/?p=127345" },
    { source: "Gridly", type: "comparison", title: "sonnen battery review Australia 2026", url: "https://www.gridly.com.au/blog/sonnen-battery-review-australia" },
    { source: "Energy Matters", type: "alert", title: "What sonnen owners should do now the company is in administration", url: "https://www.energymatters.com.au/renewable-news/sonnen-australia-administration-what-to-do/" }
  ],
  "anker-x1": [
    { source: "SolarQuotes", type: "expert", title: "Anker SOLIX reviews", url: "https://www.solarquotes.com.au/battery-storage/reviews/anker-solix-review.html", note: "Notes corrosion is excluded from warranty." },
    { source: "Solar Choice", type: "expert", title: "Anker SOLIX: independent review", url: "https://www.solarchoice.net.au/products/batteries/anker-solix-review/" },
    { source: "Energy Matters", type: "expert", title: "Anker SOLIX X1 review", url: "https://www.energymatters.com.au/anker-solix/x1-energy-storage-system-review/" }
  ]
};

// General independent testing (shown in the guide section)
window.GENERAL_REVIEWS = [
  { source: "Battery Test Centre", type: "test", title: "ITP Battery Test Centre reports (ARENA)", url: "https://arena.gov.au/knowledge-bank/itp-battery-test-centre-reports" },
  { source: "SolarQuotes", type: "test", title: "Battery Test Centre final report: only 2 of 26 batteries fault-free", url: "https://www.solarquotes.com.au/blog/battery-testing-final-report/" },
  { source: "CHOICE", type: "test", title: "CHOICE solar battery trial", url: "https://www.choice.com.au/home-improvement/energy-saving/solar/articles/solar-battery-trial" },
  { source: "Solar Choice", type: "comparison", title: "Best solar batteries 2026 (scorecard)", url: "https://www.solarchoice.net.au/solar-batteries/best/" },
  { source: "SolarQuotes", type: "comparison", title: "Best home battery 2026: Installer's Choice Awards", url: "https://www.solarquotes.com.au/blog/best-home-battery-in-australia-2026/" }
];
