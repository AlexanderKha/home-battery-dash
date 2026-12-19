(() => {
  "use strict";

  const DATA = (window.BATTERIES || []).slice();
  const REVIEWS = window.REVIEWS || {};
  const REVIEW_SOURCES = window.REVIEW_SOURCES || {};
  const REVIEW_TYPES = { expert: "Expert review", owners: "Owner reviews", "hands-on": "Hands-on", test: "Lab test", comparison: "Comparison", news: "News", alert: "Alert" };
  const COVERAGE = { strong: "Well reviewed", some: "Some reviews", thin: "Thin coverage" };
  function reviewsFor(b) { return REVIEWS[b.id] || []; }
  function coverage(b) {
    const pubs = new Set(reviewsFor(b).filter((r) => ["expert", "owners", "hands-on", "test"].includes(r.type)).map((r) => r.source));
    return { n: pubs.size, level: pubs.size >= 3 ? "strong" : pubs.size === 2 ? "some" : "thin" };
  }
  function coverageBadge(b) {
    const c = coverage(b);
    return `<span class="cov cov-${c.level}" title="${c.n} independent publisher${c.n === 1 ? "" : "s"} with reviews">${COVERAGE[c.level]}</span>`;
  }
  function reviewList(b, compact) {
    const list = reviewsFor(b);
    if (!list.length) return `<span class="muted small">No reviews found yet.</span>`;
    return `<ul class="reviews${compact ? " compact" : ""}">${list.map((r) => `<li>
      <span class="rtype rtype-${r.type}">${REVIEW_TYPES[r.type] || r.type}</span>
      <a href="${esc(r.url)}" target="_blank" rel="noopener">${compact ? esc(r.source) : esc(r.title)} ↗</a>
      ${compact ? "" : `<span class="muted small"> · ${esc(r.source)}${REVIEW_SOURCES[r.source] ? ` (${esc(REVIEW_SOURCES[r.source].kind)})` : ""}${r.note ? ". " + esc(r.note) : ""}</span>`}
    </li>`).join("")}</ul>`;
  }
  const MAX_COMPARE = 4;
  const LS = {
    get(k, d) { try { const v = localStorage.getItem("hbd:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("hbd:" + k, JSON.stringify(v)); } catch { /* ignore */ } }
  };

  // ---------- state ----------
  const DEFAULT_ASSUMP = { stcFactor: 6.8, stcPrice: 38, otherIncentive: 0, tiered: true, basis: "installed", applyRebate: true };
  const assump = Object.assign({}, DEFAULT_ASSUMP, LS.get("assump", {}));
  const shortlist = new Set(LS.get("shortlist", []));
  const notes = LS.get("notes", {});
  let compare = [];
  let view = LS.get("view", "cards");
  let sortKey = "afterMid";

  const DEFAULT_FILTERS = () => ({
    q: "",
    maxPrice: null,
    minKWh: 0,
    minMaxKWh: 0,
    minKW: 0,
    minWarranty: 0,
    chemistry: new Set(),
    architecture: new Set(),
    backup: new Set(),
    country: new Set(),
    mounting: new Set(),
    fastSwitch: false,
    outdoor: false,
    threePhase: false,
    expandable: false,
    shortlistOnly: false,
    coverage: new Set()
  });
  let filters = DEFAULT_FILTERS();

  // ---------- helpers ----------
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt$ = (n) => n == null || isNaN(n) ? "—" : "$" + Math.round(n).toLocaleString("en-AU");
  const fmtN = (n, d = 1) => n == null || isNaN(n) ? "—" : (+n).toLocaleString("en-AU", { maximumFractionDigits: d });
  const mid = (r) => r ? (r[0] + r[1]) / 2 : null;
  const range$ = (r) => r ? `${fmt$(r[0])}–${fmt$(r[1]).slice(1)}` : "—";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const LABELS = {
    architecture: { "all-in-one": "All-in-one", "ac-coupled": "AC-coupled", "battery-module": "Battery module" },
    backup: { "whole-home": "Whole-home", "partial": "Partial circuits", "inverter-dependent": "Inverter-dependent" },
    vpp: { wide: "Wide", some: "Some", limited: "Limited" }
  };

  function rebateFor(kwh) {
    if (!kwh) return 0;
    let eligible;
    if (assump.tiered) {
      eligible = Math.min(kwh, 14) + clamp(kwh - 14, 0, 14) * 0.6 + clamp(kwh - 28, 0, 22) * 0.15;
    } else {
      eligible = Math.min(kwh, 100);
    }
    return Math.floor(eligible * assump.stcFactor) * assump.stcPrice;
  }

  function priceLabel() {
    if (assump.basis === "retail") return "Retail (hardware only)";
    return assump.applyRebate ? "Installed, after est. rebate" : "Installed, before rebate";
  }

  function derive(b) {
    const u = b.base.usableKWh;
    const rebate = rebateFor(u) + (+assump.otherIncentive || 0);
    const installed = b.base.installedAUD || null;
    const retail = b.base.retailAUD || null;
    const installedAfter = installed ? [Math.max(0, installed[0] - rebate), Math.max(0, installed[1] - rebate)] : null;
    // "after" = the price on the currently selected basis (used for sort/filter/$ per kWh)
    const after = assump.basis === "retail" ? retail : (assump.applyRebate ? installedAfter : installed);
    const afterMid = mid(after);
    const perKWh = afterMid != null ? afterMid / u : null;
    const ret = b.warranty.retentionPct ?? 70;
    const yrs = b.warranty.years || 10;
    let cycles = yrs * 365;
    if (b.warranty.cycles) cycles = Math.min(cycles, b.warranty.cycles);
    const lifetimeKWh = u * cycles * ((1 + ret / 100) / 2);
    const lcos = afterMid != null ? (afterMid / lifetimeKWh) * 100 : null; // cents/kWh
    const expPerKWh = b.expansion && b.expansion.priceAUD ? mid(b.expansion.priceAUD) / b.expansion.kWh : null;
    return { rebate, installed, retail, installedAfter, after, afterMid, perKWh, lcos, expPerKWh, expandable: !!b.expansion };
  }

  // ---------- real-world annotations ----------
  function switchClass(ms) { return ms == null ? "unk" : ms <= 20 ? "good" : ms <= 1000 ? "ok" : "bad"; }
  function switchText(b) {
    const ms = b.switchoverMs;
    if (ms == null) return "Unknown / inverter-dependent";
    if (ms === 0) return "0 ms · seamless";
    if (ms <= 20) return `≤ ${ms} ms · UPS-like`;
    if (ms < 1000) return `~${ms} ms · brief flicker`;
    return `~${fmtN(ms / 1000)} s · devices reboot`;
  }
  function switchMeaning(ms) {
    if (ms == null) return "No published figure. Ask the installer what the changeover feels like.";
    if (ms <= 20) return "Lights won't flicker and computers/modems stay on, like a UPS.";
    if (ms <= 1000) return "You may see lights flicker. Most appliances carry on, but some PCs, modems or clocks may reset.";
    return "A noticeable blackout before backup kicks in. Expect clocks to reset and modems/PCs to reboot.";
  }
  function powerMeaning(kw) {
    if (kw == null) return "Depends on the paired inverter. Ask what continuous kW you'll actually get.";
    if (kw < 4) return "Essentials at once: fridge, lights, TV, Wi-Fi, plus a kettle or microwave. Big loads need multiple units.";
    if (kw < 6) return "Essentials plus one big appliance (split-system AC or oven). Running kettle + oven + AC together will exceed it.";
    if (kw < 9) return "Most of a typical home at once, including a couple of split systems or induction cooking.";
    return "Nearly a whole home, including ducted AC (3–5 kW) alongside cooking. EV charging at 7 kW would use most of it.";
  }
  function capacityMeaning(kwh) {
    const evening = 10;
    const pct = Math.round((kwh / evening) * 100);
    const essentialsH = Math.round(kwh / 0.5);
    return `About ${pct >= 100 ? "all" : pct + "%"} of a typical Sydney home's evening + overnight use (~10 kWh). In a blackout, essentials only (~0.5 kW: fridge, lights, Wi-Fi) would last about ${essentialsH} h.`;
  }
  function peakMeaning(b) {
    if (b.peakKW) return `${fmtN(b.peakKW, 2)} kW surge helps start motors (air-con compressors, pool pumps, fridges) without tripping.`;
    return b.peakNote || "Surge figure not published.";
  }

  // ---------- filters UI ----------
  const uniq = (arr) => [...new Set(arr)].sort();
  const allCountries = uniq(DATA.map((b) => b.brandCountry));
  const allMounting = uniq(DATA.flatMap((b) => b.mounting));

  function chipGroup(key, title, options) {
    return `<fieldset class="fgroup"><legend>${title}</legend><div class="chips">${options.map(([v, l]) =>
      `<label class="chip-check"><input type="checkbox" data-set="${key}" value="${esc(v)}"><span>${esc(l)}</span></label>`).join("")}</div></fieldset>`;
  }
  function rangeCtl(key, title, min, max, step, fmtFn) {
    return `<div class="fgroup"><div class="frow"><label for="f-${key}">${title}</label><output id="o-${key}"></output></div>
      <input type="range" id="f-${key}" data-range="${key}" min="${min}" max="${max}" step="${step}"></div>`;
  }
  function toggle(key, title, hint) {
    return `<label class="toggle"><input type="checkbox" data-bool="${key}"><span>${title}${hint ? `<small>${hint}</small>` : ""}</span></label>`;
  }

  const priceCeil = Math.ceil(Math.max(...DATA.flatMap((b) => [b.base.installedAUD, b.base.retailAUD].map((r) => r ? r[1] : 0))) / 1000) * 1000;
  const kwhCeil = Math.ceil(Math.max(...DATA.map((b) => b.base.usableKWh)));
  const maxKwhCeil = 70;

  function buildFilters() {
    $("#filterControls").innerHTML = [
      `<fieldset class="fgroup pricing"><legend>Pricing</legend>
        <div class="seg full" role="group" aria-label="Price basis">
          <button type="button" data-basis="installed">Installed</button>
          <button type="button" data-basis="retail">Retail</button>
        </div>
        <label class="toggle"><input type="checkbox" id="applyRebate"><span>Apply federal rebate<small>Installed prices only; needs an accredited installer</small></span></label>
      </fieldset>`,
      rangeCtl("maxPrice", "Max price (selected basis)", 3000, priceCeil, 500),
      rangeCtl("minKWh", "Min usable capacity (base)", 0, kwhCeil, 1),
      rangeCtl("minMaxKWh", "Can expand to at least", 0, maxKwhCeil, 5),
      rangeCtl("minKW", "Min continuous power", 0, 10, 1),
      rangeCtl("minWarranty", "Min warranty", 0, 15, 1),
      `<div class="fgroup toggles">
        ${toggle("fastSwitch", "UPS-like switchover", "≤ 20 ms")}
        ${toggle("expandable", "Expandable")}
        ${toggle("outdoor", "Outdoor rated")}
        ${toggle("threePhase", "3-phase compatible")}
        ${toggle("shortlistOnly", "My shortlist only", "★ saved in this browser")}
      </div>`,
      chipGroup("chemistry", "Chemistry", [["LFP", "LFP"], ["NMC", "NMC"]]),
      chipGroup("architecture", "Architecture", Object.entries(LABELS.architecture)),
      chipGroup("backup", "Backup type", Object.entries(LABELS.backup)),
      chipGroup("mounting", "Mounting", allMounting.map((m) => [m, m])),
      chipGroup("coverage", "Review coverage", Object.entries(COVERAGE)),
      chipGroup("country", "Brand country", allCountries.map((c) => [c, c]))
    ].join("");
    syncFilterInputs();
  }

  const rangeFmt = {
    maxPrice: (v) => v >= priceCeil ? "Any" : fmt$(v),
    minKWh: (v) => v == 0 ? "Any" : `${v} kWh`,
    minMaxKWh: (v) => v == 0 ? "Any" : `${v} kWh`,
    minKW: (v) => v == 0 ? "Any" : `${v} kW`,
    minWarranty: (v) => v == 0 ? "Any" : `${v} yrs`
  };

  function syncFilterInputs() {
    document.querySelectorAll("[data-range]").forEach((el) => {
      const k = el.dataset.range;
      const v = k === "maxPrice" ? (filters.maxPrice ?? priceCeil) : filters[k];
      el.value = v;
      $("#o-" + k).textContent = rangeFmt[k](+v);
    });
    document.querySelectorAll("[data-bool]").forEach((el) => { el.checked = !!filters[el.dataset.bool]; });
    document.querySelectorAll("[data-set]").forEach((el) => { el.checked = filters[el.dataset.set].has(el.value); });
    $("#search").value = filters.q;
    syncPricingInputs();
  }

  function syncPricingInputs() {
    document.querySelectorAll("button[data-basis]").forEach((el) => el.classList.toggle("on", el.dataset.basis === assump.basis));
    const ar = $("#applyRebate");
    if (ar) { ar.checked = assump.applyRebate; ar.disabled = assump.basis === "retail"; }
    document.body.dataset.priceBasis = assump.basis;
  }

  function onFilterInput(e) {
    const t = e.target;
    if (t.dataset.range) {
      const k = t.dataset.range;
      const v = +t.value;
      filters[k] = k === "maxPrice" && v >= priceCeil ? null : v;
      $("#o-" + k).textContent = rangeFmt[k](v);
    } else if (t.dataset.bool) {
      filters[t.dataset.bool] = t.checked;
    } else if (t.dataset.set) {
      const s = filters[t.dataset.set];
      t.checked ? s.add(t.value) : s.delete(t.value);
    } else return;
    render();
  }

  function matches(b, d) {
    const f = filters;
    if (f.q) {
      const hay = [b.brand, b.model, b.tagline, b.chemistry, b.brandCountry, ...(b.features || []), ...(b.requiredHardware || [])].join(" ").toLowerCase();
      if (!f.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    if (f.maxPrice != null && (d.after == null || d.after[0] > f.maxPrice)) return false;
    if (b.base.usableKWh < f.minKWh) return false;
    if (f.minMaxKWh > 0) {
      const max = b.maxKWh ?? (b.expansion ? Infinity : b.base.usableKWh);
      if (max < f.minMaxKWh) return false;
    }
    if (f.minKW > 0 && (b.continuousKW == null || b.continuousKW < f.minKW)) return false;
    if (f.minWarranty > 0 && b.warranty.years < f.minWarranty) return false;
    if (f.chemistry.size && !f.chemistry.has(b.chemistry)) return false;
    if (f.architecture.size && !f.architecture.has(b.architecture)) return false;
    if (f.backup.size && !f.backup.has(b.backup)) return false;
    if (f.country.size && !f.country.has(b.brandCountry)) return false;
    if (f.mounting.size && !b.mounting.some((m) => f.mounting.has(m))) return false;
    if (f.fastSwitch && !(b.switchoverMs != null && b.switchoverMs <= 20)) return false;
    if (f.outdoor && !b.outdoor) return false;
    if (f.threePhase && !b.threePhase) return false;
    if (f.expandable && !b.expansion) return false;
    if (f.shortlistOnly && !shortlist.has(b.id)) return false;
    if (f.coverage.size && !f.coverage.has(coverage(b).level)) return false;
    return true;
  }

  // ---------- sorting ----------
  const SORTS = [
    ["afterMid", "Price on selected basis (low → high)", (b, d) => d.afterMid, 1],
    ["perKWh", "$ per usable kWh (low → high)", (b, d) => d.perKWh, 1],
    ["lcos", "Cost per kWh over warranty (low → high)", (b, d) => d.lcos, 1],
    ["kwh", "Usable capacity (high → low)", (b) => b.base.usableKWh, -1],
    ["maxKWh", "Max expandability (high → low)", (b) => b.maxKWh, -1],
    ["kw", "Continuous power (high → low)", (b) => b.continuousKW, -1],
    ["switch", "Switchover time (fast → slow)", (b) => b.switchoverMs, 1],
    ["warranty", "Warranty years (high → low)", (b) => b.warranty.years, -1],
    ["weight", "Weight per unit (light → heavy)", (b) => b.weightKg, 1],
    ["reviews", "Review coverage (most → least)", (b) => coverage(b).n, -1],
    ["brand", "Brand (A → Z)", (b) => b.brand.toLowerCase(), 1]
  ];
  function sortList(list) {
    const s = SORTS.find((x) => x[0] === sortKey) || SORTS[0];
    const [, , get, dir] = s;
    return list.sort((a, b) => {
      const va = get(a.b, a.d), vb = get(b.b, b.d);
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      return (va > vb ? 1 : va < vb ? -1 : 0) * dir;
    });
  }

  // ---------- rendering ----------
  function chips(b) {
    return `<div class="tags">
      <span class="tag chem-${b.chemistry.toLowerCase()}">${b.chemistry}</span>
      <span class="tag">${LABELS.architecture[b.architecture]}</span>
      <span class="tag">${LABELS.backup[b.backup]} backup</span>
      <span class="tag">${esc(b.brandCountry)}</span>
    </div>`;
  }
  function priceAlt(b, d) {
    const parts = [];
    if (assump.basis !== "retail") parts.push(`Retail hardware: <strong>${d.retail ? range$(d.retail) : "n/a"}</strong>`);
    if (assump.basis === "retail" || assump.applyRebate) parts.push(`Installed: <strong>${range$(d.installed)}</strong>`);
    if (assump.basis === "retail" || !assump.applyRebate) parts.push(`After rebate: <strong>${range$(d.installedAfter)}</strong>`);
    else parts.push(`Rebate: <strong>−${fmt$(d.rebate)}</strong>`);
    return parts.map((p) => `<span>${p}</span>`).join("");
  }
  function confBadge(b) { return `<span class="conf conf-${b.confidence}" title="Data confidence">${b.confidence} confidence</span>`; }

  function card({ b, d }) {
    const inCmp = compare.includes(b.id);
    const star = shortlist.has(b.id);
    return `<article class="card${inCmp ? " selected" : ""}" data-id="${b.id}">
      <div class="card-top">
        <div>
          <p class="brand">${esc(b.brand)}</p>
          <h3>${esc(b.model)}</h3>
        </div>
        <button class="star${star ? " on" : ""}" data-star="${b.id}" aria-pressed="${star}" title="${star ? "Remove from" : "Add to"} shortlist">${star ? "★" : "☆"}</button>
      </div>
      <p class="tagline">${esc(b.tagline)}</p>
      ${b.notice ? `<p class="notice" title="${esc(b.notice)}">⚠ ${esc(b.notice.split(".")[0])}.</p>` : ""}
      <div class="price">
        <span class="price-label">${priceLabel()}</span>
        <span class="price-main">${d.after ? range$(d.after) : "No public retail price"}</span>
        <div class="price-alt">${priceAlt(b, d)}</div>
        <span class="muted small">${esc(b.base.label)}</span>
      </div>
      <dl class="stats">
        <div><dt>Usable</dt><dd>${fmtN(b.base.usableKWh)} kWh</dd></div>
        <div><dt>$/kWh</dt><dd>${fmt$(d.perKWh)}</dd></div>
        <div><dt>Continuous</dt><dd>${b.continuousKW != null ? fmtN(b.continuousKW, 2) + " kW" : "Inverter"}</dd></div>
        <div><dt>Expands to</dt><dd>${b.maxKWh ? fmtN(b.maxKWh) + " kWh" : b.expansion ? "Yes" : "No"}</dd></div>
        <div><dt>Warranty</dt><dd>${b.warranty.years} yrs${b.warranty.retentionPct ? ` · ${b.warranty.retentionPct}%` : ""}</dd></div>
        <div><dt>Switchover</dt><dd><span class="dot ${switchClass(b.switchoverMs)}"></span>${b.switchoverMs != null ? (b.switchoverMs < 1000 ? b.switchoverMs + " ms" : fmtN(b.switchoverMs / 1000) + " s") : "?"}</dd></div>
      </dl>
      ${chips(b)}
      <div class="card-foot">
        <div class="badges">${confBadge(b)}${coverageBadge(b)}</div>
        <div class="card-actions">
          <button class="btn ghost" data-detail="${b.id}">Details</button>
          <label class="cmp-check"><input type="checkbox" data-compare="${b.id}" ${inCmp ? "checked" : ""}> Compare</label>
        </div>
      </div>
    </article>`;
  }

  function table(list) {
    const cols = [
      ["", (b) => `<input type="checkbox" data-compare="${b.id}" ${compare.includes(b.id) ? "checked" : ""} aria-label="Compare ${esc(b.model)}">`],
      ["Battery", (b) => `<button class="link-btn strong" data-detail="${b.id}">${esc(b.brand)} ${esc(b.model)}</button><div class="muted small">${esc(b.base.label)}</div>`],
      ["Retail (hardware)", (b, d) => d.retail ? range$(d.retail) : "—", "num"],
      ["Installed", (b, d) => range$(d.installed), "num"],
      ["Installed after rebate", (b, d) => range$(d.installedAfter), "num"],
      ["Usable kWh", (b) => fmtN(b.base.usableKWh), "num"],
      ["$/kWh", (b, d) => fmt$(d.perKWh), "num"],
      ["¢/kWh over warranty", (b, d) => d.lcos != null ? fmtN(d.lcos, 0) + "¢" : "—", "num"],
      ["Max kWh", (b) => b.maxKWh ? fmtN(b.maxKWh) : b.expansion ? "Yes" : "—", "num"],
      ["Expansion $/kWh", (b, d) => fmt$(d.expPerKWh), "num"],
      ["Cont. kW", (b) => b.continuousKW != null ? fmtN(b.continuousKW, 2) : "Inv.", "num"],
      ["Switchover", (b) => `<span class="dot ${switchClass(b.switchoverMs)}"></span>${b.switchoverMs != null ? (b.switchoverMs < 1000 ? b.switchoverMs + " ms" : fmtN(b.switchoverMs / 1000) + " s") : "?"}`],
      ["Backup", (b) => LABELS.backup[b.backup]],
      ["Chem.", (b) => b.chemistry],
      ["Warranty", (b) => `${b.warranty.years} yrs${b.warranty.retentionPct ? " / " + b.warranty.retentionPct + "%" : ""}`],
      ["Weight", (b) => b.weightKg ? b.weightKg + " kg" : "—", "num"],
      ["Country", (b) => esc(b.brandCountry)],
      ["Reviews", (b) => coverageBadge(b)],
      ["★", (b) => `<button class="star sm${shortlist.has(b.id) ? " on" : ""}" data-star="${b.id}" aria-label="Shortlist">${shortlist.has(b.id) ? "★" : "☆"}</button>`]
    ];
    return `<div class="table-wrap"><table class="data">
      <thead><tr>${cols.map((c) => `<th class="${c[2] || ""}">${c[0]}</th>`).join("")}</tr></thead>
      <tbody>${list.map(({ b, d }) => `<tr class="${compare.includes(b.id) ? "selected" : ""}">${cols.map((c) => `<td class="${c[2] || ""}">${c[1](b, d)}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
  }

  function render() {
    const all = DATA.map((b) => ({ b, d: derive(b) }));
    const list = sortList(all.filter(({ b, d }) => matches(b, d)));
    $("#count").textContent = `${list.length} of ${DATA.length} batteries`;
    const el = $("#results");
    if (!list.length) {
      el.innerHTML = `<div class="empty"><p>No batteries match these filters.</p><button class="btn" id="emptyReset">Reset filters</button></div>`;
    } else {
      el.innerHTML = view === "table" ? table(list) : `<div class="grid">${list.map(card).join("")}</div>`;
    }
    document.querySelectorAll(".seg [data-view]").forEach((b) => b.classList.toggle("on", b.dataset.view === view));
    renderTray();
  }

  // ---------- compare ----------
  function toggleCompare(id, on) {
    if (on && !compare.includes(id)) {
      if (compare.length >= MAX_COMPARE) { flash(`You can compare up to ${MAX_COMPARE} batteries.`); render(); return; }
      compare.push(id);
    } else if (!on) compare = compare.filter((x) => x !== id);
    writeHash();
    render();
  }

  function renderTray() {
    const tray = $("#tray");
    tray.hidden = compare.length === 0;
    document.body.classList.toggle("has-tray", compare.length > 0);
    $("#trayItems").innerHTML = compare.map((id) => {
      const b = DATA.find((x) => x.id === id);
      return b ? `<span class="tray-chip">${esc(b.brand)} ${esc(b.model)}<button data-uncompare="${id}" aria-label="Remove">×</button></span>` : "";
    }).join("") + (compare.length < 2 ? `<span class="muted small">Select ${2 - compare.length} more to compare</span>` : "");
    $("#trayCompare").disabled = compare.length < 2;
    $("#trayCompare").textContent = `Compare (${compare.length})`;
  }

  // rows: [label, getter(b,d) -> display, numeric getter for "best", "min"|"max", annotate?]
  const CMP_ROWS = [
    ["Cost", [
      ["Base configuration", (b) => esc(b.base.label)],
      ["Retail (hardware only)", (b, d) => d.retail ? range$(d.retail) : "No public retail price", (b, d) => mid(d.retail), "min", "Supply price, no installation, no rebate."],
      ["Retail notes", (b) => `<span class="small">${esc(b.retailNote || "")}</span>`],
      ["Installed (before rebate)", (b, d) => range$(d.installed), (b, d) => mid(d.installed), "min"],
      ["Est. federal rebate", (b, d) => fmt$(d.rebate), (b, d) => d.rebate, "max"],
      ["Installed (after rebate)", (b, d) => range$(d.installedAfter), (b, d) => mid(d.installedAfter), "min"],
      ["$ per usable kWh", (b, d) => fmt$(d.perKWh), (b, d) => d.perKWh, "min", "On the selected price basis."],
      ["Est. cost per kWh stored over warranty", (b, d) => d.lcos != null ? fmtN(d.lcos, 0) + "¢ / kWh" : "—", (b, d) => d.lcos, "min", "Assumes 1 cycle/day for the warranty period with average degradation. Compare with Sydney peak tariffs of ~35–55¢/kWh."]
    ]],
    ["Capacity & expansion", [
      ["Usable capacity (base)", (b) => `${fmtN(b.base.usableKWh)} kWh`, (b) => b.base.usableKWh, "max"],
      ["What that means", (b) => `<span class="muted small">${capacityMeaning(b.base.usableKWh)}</span>`],
      ["Expansion step", (b) => b.expansion ? `${esc(b.expansion.unit)}` : "Not expandable"],
      ["Cost per expansion", (b) => b.expansion ? range$(b.expansion.priceAUD) : "—", (b) => b.expansion ? mid(b.expansion.priceAUD) : null, "min"],
      ["Expansion $/kWh", (b, d) => fmt$(d.expPerKWh), (b, d) => d.expPerKWh, "min"],
      ["Max capacity", (b) => b.maxKWh ? `${fmtN(b.maxKWh)} kWh` : (b.expansion ? "Varies" : "—"), (b) => b.maxKWh, "max"],
      ["Expansion notes", (b) => `<span class="small">${esc(b.maxNote)}</span>`]
    ]],
    ["Power delivery", [
      ["Continuous power", (b) => b.continuousKW != null ? `${fmtN(b.continuousKW, 2)} kW` : "Inverter-dependent", (b) => b.continuousKW, "max"],
      ["What that means", (b) => `<span class="muted small">${powerMeaning(b.continuousKW)}</span>`],
      ["Peak / surge", (b) => b.peakKW ? `${fmtN(b.peakKW, 2)} kW` : "—", (b) => b.peakKW, "max"],
      ["Power notes", (b) => `<span class="small">${esc(b.peakNote)}</span>`],
      ["Round-trip efficiency", (b) => b.rtePct ? b.rtePct + "%" : "—", (b) => b.rtePct, "max"]
    ]],
    ["Blackout behaviour", [
      ["Backup type", (b) => LABELS.backup[b.backup]],
      ["Switchover", (b) => `<span class="dot ${switchClass(b.switchoverMs)}"></span>${switchText(b)}`, (b) => b.switchoverMs, "min"],
      ["What that means", (b) => `<span class="muted small">${switchMeaning(b.switchoverMs)}</span>`],
      ["Backup notes", (b) => `<span class="small">${esc(b.backupNote)}</span>`],
      ["Off-grid capable", (b) => esc(b.offGrid)]
    ]],
    ["Battery & warranty", [
      ["Chemistry", (b) => b.chemistry],
      ["Cycle life", (b) => b.cycleLife ? b.cycleLife.toLocaleString("en-AU") + " cycles" : "—", (b) => b.cycleLife, "max"],
      ["Warranty years", (b) => `${b.warranty.years} yrs`, (b) => b.warranty.years, "max"],
      ["Warranty cycles", (b) => b.warranty.cycles ? b.warranty.cycles.toLocaleString("en-AU") : "Not cycle-capped / throughput"],
      ["Warranty throughput", (b) => b.warranty.throughputMWh ? b.warranty.throughputMWh + " MWh" : "—"],
      ["Retained capacity at end", (b) => b.warranty.retentionPct ? b.warranty.retentionPct + "%" : "—", (b) => b.warranty.retentionPct, "max"],
      ["Warranty notes", (b) => `<span class="small">${esc(b.warranty.note)}</span>`]
    ]],
    ["Installation", [
      ["Architecture", (b) => LABELS.architecture[b.architecture]],
      ["Additional hardware", (b) => `<ul class="mini">${b.requiredHardware.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>`],
      ["Weight (per unit)", (b) => b.weightKg ? `${b.weightKg} kg` : "—", (b) => b.weightKg, "min"],
      ["Mounting", (b) => b.mounting.join(", ")],
      ["Outdoor / IP rating", (b) => `${b.outdoor ? "Outdoor" : "Indoor"} · ${esc(b.ip || "—")}`],
      ["Operating temp", (b) => b.tempC ? `${b.tempC[0]} to ${b.tempC[1]} °C` : "—"],
      ["3-phase", (b) => b.threePhase ? "Yes" : "No"]
    ]],
    ["Other", [
      ["Brand country", (b) => esc(b.brandCountry)],
      ["Made in", (b) => esc(b.madeIn)],
      ["VPP support", (b) => `${LABELS.vpp[b.vppSupport]}<div class="muted small">${esc(b.vppNote)}</div>`],
      ["Features", (b) => `<ul class="mini">${b.features.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>`],
      ["Pros", (b) => `<ul class="mini pros">${b.pros.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>`],
      ["Cons", (b) => `<ul class="mini cons">${b.cons.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>`],
      ["Alerts", (b) => b.notice ? `<span class="small notice-text">⚠ ${esc(b.notice)}</span>` : "—"],
      ["Sources", (b) => b.links.map((l) => `<a class="small" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("<br>")],
      ["Data confidence", (b) => confBadge(b)]
    ]],
    ["Reviews", [
      ["Review coverage", (b) => coverageBadge(b), (b) => coverage(b).n, "max", "Number of different publishers with expert, owner, hands-on or lab reviews."],
      ["Review links", (b) => reviewList(b, true)]
    ]]
  ];

  function renderCompare() {
    const items = compare.map((id) => DATA.find((b) => b.id === id)).filter(Boolean).map((b) => ({ b, d: derive(b) }));
    const diffOnly = $("#diffOnly").checked;
    let html = `<div class="table-wrap"><table class="cmp"><thead><tr><th></th>${items.map(({ b }) =>
      `<th><p class="brand">${esc(b.brand)}</p><div class="strong">${esc(b.model)}</div><button class="link-btn small" data-uncompare="${b.id}">Remove</button></th>`).join("")}</tr></thead><tbody>`;
    for (const [group, rows] of CMP_ROWS) {
      let groupHtml = "";
      for (const [label, show, num, best, hint] of rows) {
        const cells = items.map(({ b, d }) => show(b, d));
        if (diffOnly && cells.every((c) => c === cells[0])) continue;
        let bestIdx = new Set();
        if (num && items.length > 1) {
          const vals = items.map(({ b, d }) => num(b, d));
          const valid = vals.filter((v) => v != null && !isNaN(v));
          if (valid.length > 1) {
            const target = best === "min" ? Math.min(...valid) : Math.max(...valid);
            if (!valid.every((v) => v === target)) vals.forEach((v, i) => { if (v === target) bestIdx.add(i); });
          }
        }
        groupHtml += `<tr><th scope="row">${label}${hint ? `<div class="muted small">${hint}</div>` : ""}</th>${cells.map((c, i) => `<td class="${bestIdx.has(i) ? "best" : ""}">${c}</td>`).join("")}</tr>`;
      }
      if (groupHtml) html += `<tr class="group"><th colspan="${items.length + 1}">${group}</th></tr>` + groupHtml;
    }
    html += `</tbody></table></div><p class="muted small legend"><span class="best-swatch"></span> Best in this comparison</p>`;
    $("#compareBody").innerHTML = html;
  }

  function openCompare() {
    if (compare.length < 2) return;
    renderCompare();
    const dlg = $("#compareDialog");
    if (!dlg.open) dlg.showModal();
  }

  // ---------- detail ----------
  function openDetail(id) {
    const b = DATA.find((x) => x.id === id);
    if (!b) return;
    const d = derive(b);
    $("#detailTitle").innerHTML = `<span class="brand">${esc(b.brand)}</span> ${esc(b.model)}`;
    const row = (k, v) => `<div class="kv"><dt>${k}</dt><dd>${v}</dd></div>`;
    $("#detailBody").innerHTML = `
      <p class="tagline">${esc(b.tagline)}</p>
      ${chips(b)}
      ${b.notice ? `<p class="notice">⚠ ${esc(b.notice)}</p>` : ""}
      <div class="detail-price five">
        <div><span class="muted small">Retail (hardware)</span><strong>${d.retail ? range$(d.retail) : "n/a"}</strong></div>
        <div><span class="muted small">Installed</span><strong>${range$(d.installed)}</strong></div>
        <div><span class="muted small">Est. rebate</span><strong>−${fmt$(d.rebate)}</strong></div>
        <div><span class="muted small">Installed after rebate</span><strong class="accent">${range$(d.installedAfter)}</strong></div>
        <div><span class="muted small">$/usable kWh (${assump.basis === "retail" ? "retail" : assump.applyRebate ? "after rebate" : "installed"})</span><strong>${fmt$(d.perKWh)}</strong></div>
      </div>
      <p class="muted small">${esc(b.base.label)}${b.retailNote ? " · " + esc(b.retailNote) : ""}</p>

      <h3>Real-world meaning</h3>
      <div class="meaning">
        <div><h4>${fmtN(b.base.usableKWh)} kWh usable</h4><p>${capacityMeaning(b.base.usableKWh)}</p></div>
        <div><h4>${b.continuousKW != null ? fmtN(b.continuousKW, 2) + " kW continuous" : "Power: inverter-dependent"}</h4><p>${powerMeaning(b.continuousKW)}</p></div>
        <div><h4>Surge</h4><p>${esc(peakMeaning(b))}</p></div>
        <div><h4><span class="dot ${switchClass(b.switchoverMs)}"></span>${switchText(b)}</h4><p>${switchMeaning(b.switchoverMs)} ${esc(b.switchoverNote)}</p></div>
      </div>

      <h3>Specifications</h3>
      <dl class="kvs">
        ${row("Chemistry", b.chemistry)}
        ${row("Architecture", `${LABELS.architecture[b.architecture]}<div class="muted small">${esc(b.architectureNote)}</div>`)}
        ${row("Expansion", b.expansion ? `${esc(b.expansion.unit)}: ${range$(b.expansion.priceAUD)} (${fmt$(d.expPerKWh)}/kWh)` : "Not expandable")}
        ${row("Max capacity", `${b.maxKWh ? fmtN(b.maxKWh) + " kWh" : "Varies"}<div class="muted small">${esc(b.maxNote)}</div>`)}
        ${row("Backup", `${LABELS.backup[b.backup]}<div class="muted small">${esc(b.backupNote)}</div>`)}
        ${row("Off-grid", esc(b.offGrid))}
        ${row("Round-trip efficiency", b.rtePct ? b.rtePct + "%" : "—")}
        ${row("Cycle life", `${b.cycleLife ? b.cycleLife.toLocaleString("en-AU") : "—"}<div class="muted small">${esc(b.cycleNote)}</div>`)}
        ${row("Warranty", `${b.warranty.years} years${b.warranty.cycles ? " / " + b.warranty.cycles.toLocaleString("en-AU") + " cycles" : ""}${b.warranty.throughputMWh ? " / " + b.warranty.throughputMWh + " MWh" : ""}${b.warranty.retentionPct ? " · " + b.warranty.retentionPct + "% retained" : ""}<div class="muted small">${esc(b.warranty.note)}</div>`)}
        ${row("Est. cost per kWh over warranty", d.lcos != null ? fmtN(d.lcos, 0) + "¢/kWh" : "—")}
        ${row("Weight", `${b.weightKg ? b.weightKg + " kg" : "—"}<div class="muted small">${esc(b.weightNote)}</div>`)}
        ${row("Dimensions", b.dimensionsMm ? esc(b.dimensionsMm) + " mm" : "—")}
        ${row("Mounting", b.mounting.join(", "))}
        ${row("Location / IP", `${b.outdoor ? "Indoor or outdoor" : "Indoor"} · ${esc(b.ip || "—")}`)}
        ${row("Operating temperature", b.tempC ? `${b.tempC[0]} to ${b.tempC[1]} °C` : "—")}
        ${row("3-phase", b.threePhase ? "Compatible" : "No")}
        ${row("Additional hardware", `<ul class="mini">${b.requiredHardware.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>`)}
        ${row("VPP support", `${LABELS.vpp[b.vppSupport]}<div class="muted small">${esc(b.vppNote)}</div>`)}
        ${row("Brand country / made in", `${esc(b.brandCountry)} · ${esc(b.madeIn)}`)}
      </dl>

      <div class="two-col">
        <div><h3>Features</h3><ul class="mini">${b.features.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div><h3>Pros & cons</h3><ul class="mini pros">${b.pros.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><ul class="mini cons">${b.cons.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
      </div>

      <h3>Reviews ${coverageBadge(b)}</h3>
      ${reviewList(b, false)}

      <h3>My notes <span class="muted small">(saved in this browser)</span></h3>
      <textarea class="notes" data-notes="${b.id}" rows="3" placeholder="Quotes received, installer comments, questions…">${esc(notes[b.id] || "")}</textarea>

      <p class="detail-foot">${confBadge(b)} ${b.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join(" ")}</p>
    `;
    $("#detailDialog").showModal();
  }

  // ---------- hash (shareable compare) ----------
  function writeHash() {
    const h = compare.length ? "#compare=" + compare.join(",") : "";
    history.replaceState(null, "", location.pathname + location.search + h);
  }
  function readHash() {
    const m = location.hash.match(/compare=([^&]+)/);
    if (m) compare = m[1].split(",").filter((id) => DATA.some((b) => b.id === id)).slice(0, MAX_COMPARE);
  }

  // ---------- misc ----------
  let flashTimer;
  function flash(msg) {
    let el = $("#flash");
    if (!el) { el = document.createElement("div"); el.id = "flash"; el.className = "flash"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function initAssumptions() {
    ["stcFactor", "stcPrice", "otherIncentive"].forEach((k) => {
      const el = $("#" + k);
      el.value = assump[k];
      el.addEventListener("input", () => { assump[k] = parseFloat(el.value) || 0; LS.set("assump", assump); render(); });
    });
    const t = $("#tiered");
    t.checked = assump.tiered;
    t.addEventListener("change", () => { assump.tiered = t.checked; LS.set("assump", assump); render(); });
  }

  function init() {
    $("#reviewed").textContent = new Date(window.DATA_REVIEWED || Date.now()).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
    const sc = $("#sourceCards");
    if (sc) sc.innerHTML = Object.entries(REVIEW_SOURCES).map(([name, v]) => `<article><h3>${esc(name)}</h3><p><strong>${esc(v.kind)}</strong></p><p class="muted small">${esc(v.note)}</p></article>`).join("");
    const gr = $("#generalReviews");
    if (gr) gr.innerHTML = `<ul class="reviews">${(window.GENERAL_REVIEWS || []).map((r) => `<li><span class="rtype rtype-${r.type}">${REVIEW_TYPES[r.type]}</span> <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)} ↗</a> <span class="muted small">· ${esc(r.source)}</span></li>`).join("")}</ul>`;
    $("#sort").innerHTML = SORTS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("");
    $("#sort").value = sortKey;
    initAssumptions();
    buildFilters();
    readHash();

    $("#filterControls").addEventListener("input", onFilterInput);
    $("#filterControls").addEventListener("change", onFilterInput);
    $("#search").addEventListener("input", (e) => { filters.q = e.target.value.trim(); render(); });
    $("#sort").addEventListener("change", (e) => { sortKey = e.target.value; render(); });
    $("#clearFilters").addEventListener("click", () => { filters = DEFAULT_FILTERS(); syncFilterInputs(); render(); });
    $("#filterControls").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-basis]");
      if (!btn) return;
      assump.basis = btn.dataset.basis; LS.set("assump", assump); syncPricingInputs(); render();
    });
    $("#filterControls").addEventListener("change", (e) => {
      if (e.target.id === "applyRebate") { assump.applyRebate = e.target.checked; LS.set("assump", assump); render(); }
    });
    $("#filtersToggle").addEventListener("click", () => $("#filters").classList.toggle("open"));
    document.querySelectorAll(".seg [data-view]").forEach((btn) => btn.addEventListener("click", () => { view = btn.dataset.view; LS.set("view", view); render(); }));

    document.addEventListener("click", (e) => {
      const t = e.target.closest("[data-star],[data-detail],[data-uncompare],[data-close],#emptyReset");
      if (!t) return;
      if (t.dataset.star) {
        const id = t.dataset.star;
        shortlist.has(id) ? shortlist.delete(id) : shortlist.add(id);
        LS.set("shortlist", [...shortlist]);
        render();
      } else if (t.dataset.detail) openDetail(t.dataset.detail);
      else if (t.dataset.uncompare) {
        toggleCompare(t.dataset.uncompare, false);
        if ($("#compareDialog").open) compare.length < 2 ? $("#compareDialog").close() : renderCompare();
      } else if (t.hasAttribute("data-close")) t.closest("dialog").close();
      else if (t.id === "emptyReset") { filters = DEFAULT_FILTERS(); syncFilterInputs(); render(); }
    });
    document.addEventListener("change", (e) => {
      if (e.target.dataset && e.target.dataset.compare) toggleCompare(e.target.dataset.compare, e.target.checked);
    });
    document.addEventListener("input", (e) => {
      if (e.target.dataset && e.target.dataset.notes) { notes[e.target.dataset.notes] = e.target.value; LS.set("notes", notes); }
    });
    document.querySelectorAll("dialog").forEach((dlg) => dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }));

    $("#trayCompare").addEventListener("click", openCompare);
    $("#trayClear").addEventListener("click", () => { compare = []; writeHash(); render(); });
    $("#diffOnly").addEventListener("change", renderCompare);
    $("#copyLink").addEventListener("click", async () => {
      writeHash();
      try { await navigator.clipboard.writeText(location.href); flash("Comparison link copied"); }
      catch { prompt("Copy this link:", location.href); }
    });

    render();
    if (compare.length >= 2) openCompare();
  }

  init();
})();
