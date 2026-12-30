(() => {
  "use strict";
  const P = window.PreCool, $ = id => document.getElementById(id), Z = [0, 1, 2, 3, 4, 5, 6, 7];
  const C = { blue: "#1f77d4", red: "#d3302f", green: "#17a34a", amber: "#e8a317", orange: "#e0641f", ink: "#0f2536", mute: "#5a6b7a", line: "#dde5ec", grey: "#8b98a3" };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const zonesText = a => (a.length > 1 ? "zones " : "zone ") + list(a.map(z => z + 1)), cap = s => s[0].toUpperCase() + s.slice(1);
  const icon = (d, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra || ""}>${d}</svg>`;
  const I = {
    ok: '<circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.4l3 3 6-6.4"/>', block: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9v6M12 9v6M17 9v6"/>',
    gap: '<path d="M2 15h7c2 0 2-7 5-7s2 3 8 3"/><path d="M3 20h18M3 7h6"/>', fan: '<circle cx="12" cy="12" r="1.6"/><path d="M12 10.4C9 7 11 3 13.5 3.5S15 9 12 10.4M13.6 12.6c4.300-1.300 7 2 5.400 4s-5.400-.5-5.400-4M10.700 13c-.7 4.500-5 5.200-6 2.800s2.500-4.500 6-2.800"/>',
    heat: '<path d="M10 14V5a2.500 2.500 0 0 1 5 0v9a4.500 4.500 0 1 1-5 0z"/><path d="M12.500 9v8"/>',
    eye: '<path d="M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="2.800"/>',
    wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7"/>', snow: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
    drop: '<path d="M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z"/>', one: '<circle cx="12" cy="12" r="3"/><path d="M6 6a8.500 8.500 0 0 0 0 12M18 6a8.500 8.500 0 0 1 0 12"/>', cross: '<circle cx="12" cy="12" r="9.500"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7"/>', warn: '<path d="M12 3.500L22 20H2z"/><path d="M12 10v4.500M12 17.300v.1"/>',
    play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', pause: '<path d="M8 4v16M16 4v16" stroke-width="4"/>', again: '<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500"/>'
  };
  const CASE = {
    normal: ["Healthy load", "ok", "Nothing is wrong. The light should stay green."],
    blockage: ["Vents blocked, zone 5", "block", "The vents of zone 5 are nearly closed, so little air gets in."],
    bypass_gap: ["Loose tarp, zone 1", "gap", "The tarp is loose at the top. Cold air escapes over the fruit."],
    weak_fan: ["Weak fan", "fan", "The fan works at half strength, so every zone gets less air."],
    warm_twin: ["Hidden fault, zone 4", "heat", "In zone 4, 40% of the air slips past the fruit, and that fruit came in warmer. Untick the fruit reading and the light misses it."],
    package_bypass: ["Air slips past the fruit inside the cartons, zone 3", "", "In zone 3, half the air slips past the fruit inside the cartons."],
    cool_pallet: ["No fault, but zone 6 fruit came in cooler", "", "Nothing is wrong, but zone 6 fruit came in at 20 °C. Untick the fruit reading and the light gives a false alarm."],
    bypass_gap_small: ["Slightly loose tarp, zone 1", "", "A small gap at the top. It hardly slows the cooling."],
    mixed_return: ["Loose tarp, and the return air mixes", "", "The tarp is loose at the top, and the air coming back mixes between zones."],
    jet_missed: ["Loose tarp, and the sensor misses the jet", "", "The tarp is loose, but the zone 1 sensor sits outside the escaping air."],
    sensor_gain_drift: ["No fault, but the zone 7 speed sensor reads 40% low", "", "Nothing is wrong with the load. One air-speed sensor has drifted."],
    sensor_dead: ["No fault, but the zone 7 sensors are dead", "", "Nothing is wrong with the load. The zone 7 sensors have stopped working."],
    evaporation: ["No fault, the fruit also loses water", "", "Nothing is wrong. The fruit also loses some heat as water vapour."]
  }, MAIN = ["normal", "blockage", "bypass_gap", "weak_fan", "warm_twin"], HARD = ["bypass_gap", "bypass_gap_small", "mixed_return", "jet_missed", "warm_twin", "cool_pallet", "sensor_gain_drift", "weak_fan"];
  const LABEL = {
    "PASS": ["Pass", C.green, ""], "BYPASS-LIKE": ["Air skips the fruit", C.red, "The air is fast but picks up little heat. Check the tarp seal and the gaps between pallets."],
    "RESTRICTED-LIKE": ["Too little air", C.red, "Little air is getting through. Check that the vents line up, and look for liners and tight stacking."],
    "DEAD ZONE OR SENSOR": ["No air, or sensor fault", C.red, "Little air and little heat. The face is blocked, or a sensor has a problem."],
    "LOW HEAT PICKUP": ["Low heat pickup", C.amber, "The air speed is normal but it picks up little heat. Air may be passing around the fruit."],
    "SENSOR FAULT": ["No reading", C.grey, "No reading is coming from this zone. Check its sensors."]
  };
  const VERDICT = { hit: ["Right alarm: it cools slowly", "good-t"], false: ["False alarm: it cools normally", "bad-t"], batch: ["Slow, caught only by the whole-batch check", ""], missed: ["Missed: it cools slowly, no warning", "bad-t"], ok: ["No alarm, cools normally", ""] };
  const SLIDERS = [
    ["Air and fruit"], ["tSupply", "Cold air temperature (°C)", -2, 10, .5], ["mass", "Fruit in each zone (kg)", 20, 300, 10], ["flow", "Planned airflow per zone (L/s)", 20, 300, 10], ["fanHealth", "Fan strength (1 = healthy)", .3, 1, .05], ["hours", "Hours simulated", 4, 24, 1], ["evap", "Fruit also loses heat by evaporation"],
    ["Sensor rail"], ["mix", "Return air mixing between zones", 0, .45, .05], ["jet", "Share of a gap's jet the sensor sees", 0, 2, .1], ["sigmaT", "Temperature noise (°C)", 0, 1, .05], ["sigmaV", "Speed noise (m/s)", 0, .3, .01], ["biasSigma", "Fixed speed error, each sensor (m/s)", 0, .3, .01], ["fruitSigma", "Error of the fruit reading (°C)", 0, 4, .5], ["seed", "Random seed", 0, 99, 1]
  ];
  const ZONE_INPUTS = [["tInit", "Start temperature (°C)", 3, 45, .5], ["resistance", "Vent resistance (×)", .2, 1000, .5], ["gap", "Open gap (m²)", 0, .5, .01], ["bypass", "Air skipping fruit (0 to 1)", 0, .95, .05], ["gain", "Speed sensor gain", .1, 3, .05]];
  let current = "blockage", S, R, tab = "map", at = 0, playing = null;

  function load(name) {
    const c = P.CASES[name].cfg, s = P.CASES[name].sens, per = (v, d) => Array.isArray(v) ? v.slice() : Array(8).fill(d);
    current = name;
    S = { tSupply: 2, mass: 100, flow: 100, fanHealth: c.fanHealth || 1, hours: 12, evap: !!c.transpiration, mix: s.mix || 0, jet: s.jet == null ? 1 : s.jet, sigmaT: .1, sigmaV: .05, biasSigma: 0, fruitSigma: 1, seed: 0, errors: false,
      fruit: S ? S.fruit : true, fix: false, tInit: per(c.tInit, 27), resistance: per(c.resistance, 1), gap: per(c.gap, 0), bypass: per(c.bypass, 0), gain: per(s.gain, 1), works: Z.map(z => !(s.failed || []).includes(z)) };
  }
  const inputs = () => [{ tSupply: S.tSupply, mass: S.mass, flow: S.flow / 1000, fanHealth: S.fanHealth, duration: S.hours * 3600, transpiration: S.evap ? 5e-10 : 0, tInit: S.tInit, resistance: S.resistance, gap: S.gap, bypass: S.bypass },
    { mix: S.mix, jet: S.jet, sigmaT: S.errors ? S.sigmaT : 0, sigmaV: S.errors ? S.sigmaV : 0, biasSigma: S.errors ? S.biasSigma : 0, gain: S.gain, seed: S.seed, failed: Z.filter(z => !S.works[z]) }];
  const tidy = (x, d) => x.toFixed(d).replace(/^-(0(\.0+)?)$/, "$1"), sign = (x, d) => (+x.toFixed(d) > 0 ? "+" : "") + tidy(x, d).replace("-", "−"), hrs = x => Number.isFinite(x) ? x.toFixed(1) + " h" : "over " + S.hours + " h";

  const fixHours = () => R.fix ? P.sevenEighths(R.fix).map(x => x / 3600) : R.hours, shown = () => S.fix && R.fix ? R.fix : R.never, airNow = i => i < shown().fixStep ? R.res.air : R.ref.air;
  function compute(keepTime) {
    try {
      if (Math.min(...S.tInit) <= S.tSupply) throw new Error("the fruit must start warmer than the cold air");
      R = P.evaluate(...inputs(), S.fruit, S.errors ? S.fruitSigma : 0); const c = R.res.c, broken = c.fanHealth < 1 || S.resistance.some(x => x > 1) || S.gap.some(x => x > 0) || S.bypass.some(x => x > 0);
      R.hours0 = P.sevenEighths(R.ref).map(x => x / 3600); R.fix = broken ? P.simulate(inputs()[0], true, 10) : null; R.never = P.simulate(inputs()[0], true); R.usual = P.simulate(Object.assign(P.faultFree(R.res.c), { tInit: P.BASE.tInit, transpiration: 0 })); R.stop = P.stopStep(R.never); R.stopFix = R.fix ? P.stopStep(R.fix) : R.stop; if (!broken) S.fix = false; $("error").hidden = true; $("live").hidden = false;
    } catch (e) { $("error").hidden = false; $("live").hidden = true; $("error").innerHTML = icon(I.warn) + `<h1>These inputs cannot be simulated</h1><p>${esc(cap(e.message))}.</p>`; return; }
    drawTop(); if (!keepTime) replay(); drawTab();
  }

  const lightText = r => { const f = r.diag.flagged, dead = f.length && f.every(z => r.diag.labels[z] === "SENSOR FAULT"), n = list(f.map(z => z + 1)); return r.diag.status === "BATCH LOW" ? "BATCH LOW" : !f.length ? "PASS" : dead ? "SENSOR FAULT, ZONE " + n.replace("and", "AND") : (f.length > 1 ? "CHECK ZONES " : "CHECK ZONE ") + n.replace("and", "AND"); };
  const warmest = (r, i) => i > 0 ? Math.max(...r.mean.slice(i * 8, i * 8 + 8)) : NaN;
  function drawTop() {
    const d = R.diag, others = Z.filter(z => !R.slow.includes(z)), worst = Math.max(...R.hours), usual = others.length ? Math.max(...others.map(z => R.hours[z])) : NaN, healthy = Math.max(...R.hours0), a = R.res.air, b = R.ref.air, one = P.opening(R.res) - P.opening(R.usual);
    const size = Math.abs(one), today = size < .5 ? ["Looks normal", R.slow.length ? "Nobody would notice." : "Nothing to notice."] : size < 2 ? ["Hardly moves", R.slow.length ? "Easy to miss, and no zone number." : "The cooling is fine."] : ["Clearly off", "But it cannot say which zone."];
    $("today").innerHTML = `<h3>${icon(I.eye)}Today: one return-air reading</h3><strong>${sign(one, 1)} °C</strong> <small>against a healthy load</small><p><b>${today[0]}.</b> ${today[1]}</p>`;
    const f = d.flagged, ns = and => f.length < 2 ? f.map(z => z + 1).join() : f.slice(0, -1).map(z => z + 1).join(", ") + and + (f[f.length - 1] + 1), dead = f.length && f.every(z => d.labels[z] === "SENSOR FAULT"), kinds = [...new Set(f.map(z => d.labels[z]))];
    const local = d.status === "BATCH LOW" ? ["पूरा बैच धीमा है", "पूर्ण बॅच हळू"] : !f.length ? ["सब ठीक है", "सर्व ठीक आहे"] : dead ? [`ज़ोन ${ns(" और ")} सेंसर जाँचें`, `झोन ${ns(" आणि ")} सेन्सर तपासा`] : [`ज़ोन ${ns(" और ")} जाँचें`, `झोन ${ns(" आणि ")} तपासा`];
    const todo = d.status === "BATCH LOW" ? "Every zone is short of cooling. Check the fan and the tarp." : !f.length ? "Carry on. No zone stands out." : kinds.map(k => (kinds.length > 1 ? cap(zonesText(f.filter(z => d.labels[z] === k))) + ": " : "") + LABEL[k][2]).join(" ") + (d.batchLow && !dead ? " The whole batch is low too." : "");
    $("light").className = "light " + (d.status === "BATCH LOW" ? "low" : !f.length ? "pass" : "stop");
    $("light").innerHTML = `<h3>With PreCool Pulse: the light at minute 5</h3><strong>${lightText(R)}</strong><em lang="hi">${local[0]}</em> <em lang="mr">${local[1]}</em><p>${todo}</p>`;
    const [mark, why] = P.grade(R, inputs()[1]), many = R.slow.length > 1, late = 60 * (Math.max(...fixHours()) - healthy), never = 60 * (worst - healthy), power = (never - late) / 60 * 5.6;
    const fact = !R.slow.length ? "Every zone cools as fast as in a healthy load" : R.slow.length === 8 ? `Every zone is slow: up to ${hrs(worst)}, against ${hrs(healthy)} in a healthy load` : `${cap(zonesText(R.slow))} ${many ? "need" : "needs"} ${many ? "up to " : ""}${hrs(worst)} to cool` + (Number.isFinite(usual) ? `, the others ${hrs(usual)}` : "");
    const gains = [Number.isFinite(never) ? `${Math.round(late)} minutes late, not ${Math.round(never)}` : "on time, not left behind", warmest(R.never, R.stop) - warmest(R.fix || R.never, R.stopFix) > .3 ? `Warmest zone when the batch stops: ${warmest(R.fix || R.never, R.stopFix).toFixed(1)} °C, not ${warmest(R.never, R.stop).toFixed(1)} °C` : "", power > 3 && S.fanHealth >= 1 && !S.gap.some(x => x > 0) ? `About ${Math.round(power)} kWh less than waiting for ${zonesText(R.slow.length ? R.slow : [0])}` : ""].filter(Boolean);
    const answer = S.fix && R.fix && !Number.isFinite(late) ? "<p>This run is too short to compare. Raise the hours simulated.</p>" : S.fix && R.fix ? `<p><b class="good-t">The slowest zone is ${gains[0]}.</b> ${gains.slice(1).join(". ")}.</p>` : `<p>${fact}. <b class="${mark === "right" ? "good-t" : mark === "wrong" ? "bad-t" : "part-t"}">The light is ${mark === "partly" ? "only partly right" : mark}.</b> ${why}</p>`;
    $("truth").innerHTML = `<h3>${S.fix && R.fix ? "Cleared at minute 10" : "What the fruit really does"}</h3>${answer}` + (R.fix && R.slow.length ? `<button id="fix" class="act small">${S.fix ? "Show it left alone" : "Clear it at minute 10"}</button>` : "");
    const wet = P.sum(R.res.ql) * R.res.c.dt / P.sum(R.res.tInit.map((t, z) => (t - R.res.final[z]) * R.res.c.mass * R.res.c.cp)), cool = S.fix && R.fix ? Math.max(...fixHours()) : worst;
    const k = (i, col, name, val, sub) => `<div class="kpi">${icon(I[i], ` style="color:${col}"`)}<span>${name}</span><strong>${val}</strong><small>${sub}</small></div>`;
    $("kpis").innerHTML = k("clock", C.ink, "Slowest zone cools in", hrs(cool), Number.isFinite(cool / healthy) ? (cool / healthy).toFixed(2) + "× a healthy load" : "longer than this run") + k("snow", C.blue, "Air reaching the fruit", (P.sum(a.contact) / P.sum(b.contact) * 100).toFixed(0) + "%", "of a healthy load")
      + k("wind", "#12a07a", "Pressure across the load", a.dp.toFixed(0) + " Pa", sign(a.dp - b.dp, 0) + " Pa against healthy") + k("drop", "#12a07a", "Heat leaving as water vapour", (wet * 100).toFixed(0) + "%", "air sensors cannot see it");
  }

  /* ---------- drawing of the load ---------- */
  const TOP = 54, RH = 33, H = 352, canvas = $("air"), g = canvas.getContext("2d");
  let W = 600, dots = [], spin = 0, last = 0;
  const mixColour = (t, a, b) => { t = Math.max(0, Math.min(1, t)); return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join()})`; };
  const airColour = t => t < .5 ? mixColour(t * 2, [31, 119, 212], [120, 110, 120]) : mixColour(t * 2 - 1, [120, 110, 120], [224, 100, 31]);
  const boxColour = t => t < .5 ? mixColour(t * 2, [191, 221, 248], [240, 236, 228]) : mixColour(t * 2 - 1, [240, 236, 228], [247, 190, 140]);
  function size() { const r = canvas.getBoundingClientRect(), q = Math.min(2, window.devicePixelRatio || 1); if (!r.width) return; W = r.width; canvas.width = W * q; canvas.height = H * q; g.setTransform(q, 0, 0, q, 0, 0); }
  const shape = () => { const small = W < 420, L = W * (small ? .27 : .29), Rr = W * (small ? .64 : .67); return { small, L, Rr, rail: Rr + W * .035, wall: W - (small ? 46 : 78), fan: W - (small ? 24 : 40), fr: small ? 17 : 26 }; };
  function step(dt) {
    const i = Math.min(at, R.res.steps - 1), o = shape(), a = airNow(i), run = shown(), m0 = R.ref.air.contact[0], base = W * .16;
    spin += dt * 9 * Math.sqrt(i < run.fixStep ? S.fanHealth : 1);
    for (const z of Z) {
      for (const [kind, m] of [["in", a.contact[z]], ["around", a.around[z]], ["gap", a.gap[z]]]) {
        const rel = Math.min(m / m0, 5);
        if (Math.random() < dt * 4.2 * rel) dots.push({ z, kind, x: -4, y: TOP + (z + .18 + .64 * Math.random()) * RH, j: Math.random(), v: base * (kind === "gap" ? 1.5 : .55 + .45 * Math.min(1.3, rel)), h: 0 });
      }
    }
    dots = dots.filter(p => {
      p.x += p.v * dt; const mid = TOP + (p.z + .5) * RH, out = (run.out[i * 8 + p.z] - S.tSupply) / 20;
      if (p.kind === "in") p.h = p.x < o.L ? 0 : p.x < o.Rr ? out * (p.x - o.L) / (o.Rr - o.L) : out;
      if (p.kind === "gap") { const lane = p.z ? TOP + p.z * RH : TOP - 12 - p.j * 14, near = Math.max(0, Math.min(1, (p.x - W * .08) / (o.L - W * .1))), past = Math.max(0, Math.min(1, (p.x - o.Rr) / (o.rail - o.Rr + 8))); p.yy = (p.y + (lane - p.y) * near) * (1 - past) + (mid - 6 + p.j * 12) * past; }
      else if (p.kind === "around") { const inside = p.x > o.L && p.x < o.Rr; p.yy = inside ? TOP + (p.z + (p.j < .5 ? .06 : .94)) * RH : p.y; } else p.yy = p.y;
      if (p.x > o.rail + 10) { const f = Math.min(1, (p.x - o.rail - 10) / (o.fan - o.rail - 10)); p.yy += (TOP + 4 * RH - p.yy) * f * f; }
      return p.x < o.fan - 4;
    });
    if (dots.length > 900) dots.splice(0, dots.length - 900);
  }
  const text = (s, x, y, size, colour, align, weight) => { g.font = `${weight || 700} ${size}px Mulish, "Segoe UI", sans-serif`; g.fillStyle = colour; g.textAlign = align || "left"; g.fillText(s, x, y); };
  function paint() {
    const o = shape(), i = Math.min(at, R.res.steps - 1), bottom = TOP + 8 * RH, run = shown(), open = i < run.fixStep, gapAt = open ? S.gap.findIndex(x => x > 0) : -1, hasTop = open && S.gap[0] > 0, weak = open && S.fanHealth < .999;
    g.clearRect(0, 0, W, H);
    g.fillStyle = "#e6f1fb"; g.fillRect(0, hasTop ? TOP - 34 : TOP - 6, o.L - 6, 8 * RH + (hasTop ? 40 : 12)); g.fillStyle = "#fdf1e8"; g.fillRect(o.Rr + 4, TOP - 6, o.wall - o.Rr - 4, 8 * RH + 12);
    if (hasTop) { g.fillStyle = "#e6f1fb"; g.fillRect(o.L - 6, TOP - 34, o.Rr - o.L + 6, 26); }
    for (const z of Z) {
      const y = TOP + z * RH, bad = open && R.diag.flagged.includes(z), w = (o.Rr - o.L) / 3;
      if (bad) { g.fillStyle = "#d3302f22"; g.fillRect(o.L - 6, y, o.rail - o.L + 20, RH); }
      for (let k = 0; k < 3; k++) {
        const c = [0, 2, 4][k], x = o.L + k * w, t = (run.cells[(i * 8 + z) * 5 + c] - S.tSupply) / 25;
        g.fillStyle = boxColour(t); g.strokeStyle = bad ? C.red : "#9a7a55"; g.lineWidth = bad ? 1.8 : 1; g.beginPath(); g.roundRect(x + 2, y + 4, w - 4, RH - 8, 4); g.fill(); g.stroke();
      }
      if (open && S.resistance[z] >= 1.5) { g.fillStyle = "#4b3a2a"; const n = Math.min(3, 1 + Math.log10(S.resistance[z])) * 2; g.fillRect(o.L + 1, y + 5, n, RH - 10); g.fillRect(o.Rr - n - 1, y + 5, n, RH - 10); }
    }
    for (const p of dots) { g.fillStyle = airColour(p.h); g.globalAlpha = p.kind === "in" && p.x > o.L && p.x < o.Rr ? .8 : 1; g.beginPath(); g.arc(p.x, p.yy, o.small ? 2.3 : 3.1, 0, 7); g.fill(); } g.globalAlpha = 1;
    for (const z of Z) {
      const y = TOP + (z + .5) * RH, bad = open && R.diag.flagged.includes(z), s = o.small ? "Z" + (z + 1) : "Zone " + (z + 1), ww = o.small ? 24 : 54;
      g.fillStyle = bad ? C.red : "#ffffffee"; g.beginPath(); g.roundRect(o.L - ww - 8, y - 10, ww, 20, 5); g.fill(); text(s, o.L - 8 - ww / 2, y + 4.5, o.small ? 12 : 13, bad ? "#fff" : C.ink, "center", 800);
      text(run.mean[i * 8 + z].toFixed(1) + "°", (o.L + o.Rr) / 2, y + 5, o.small ? 12 : 14, C.ink, "center", 800);
      g.fillStyle = open ? LABEL[R.diag.labels[z]][1] : C.green; g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(o.rail, y, 7, 0, 7); g.fill(); g.stroke();
    }
    g.setLineDash([5, 4]); g.strokeStyle = C.ink; g.lineWidth = 1.5; g.strokeRect(o.rail - 12, TOP - 2, 24, 8 * RH + 4); g.setLineDash([]);
    g.strokeStyle = "#34506a"; g.lineWidth = 4; g.lineJoin = "round"; g.beginPath();
    if (hasTop) { g.moveTo(o.L - 6, TOP - 6); g.lineTo(o.Rr - 14, TOP - 6); g.bezierCurveTo(o.Rr, TOP - 46, o.rail + 6, TOP - 46, o.rail + 26, TOP - 14); g.lineTo(o.wall, TOP - 6); } else { g.moveTo(o.L - 6, TOP - 6); g.lineTo(o.wall, TOP - 6); } g.lineTo(o.wall, bottom + 6); g.stroke();
    g.strokeStyle = "#c5d2dd"; g.beginPath(); g.moveTo(0, bottom + 8); g.lineTo(W, bottom + 8); g.stroke();
    const fy = TOP + 4 * RH; g.fillStyle = "#fff"; g.strokeStyle = C.ink; g.lineWidth = 2.5; g.beginPath(); g.arc(o.fan, fy, o.fr, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#34506a";
    for (let k = 0; k < 3; k++) { g.save(); g.translate(o.fan, fy); g.rotate(spin + k * 2.094); g.beginPath(); g.ellipse(o.fr * .5, 0, o.fr * .42, o.fr * .2, .35, 0, 7); g.fill(); g.restore(); }
    text(weak ? "Weak fan" : "Fan", o.fan, fy + o.fr + 18, 13, weak ? C.red : C.ink, "center", 800);
    text("Cold air in", 2, hasTop ? 14 : TOP - 14, 14, "#0f62b5", "left", 800); if (!o.small) text("Return air", (o.rail + 14 + o.wall) / 2, bottom - 6, 12.5, "#b14a10", "center", 800);
    text(o.small ? "Fruit in cartons, °C" : "Fruit in vented cartons, average °C", (o.L + o.Rr) / 2 - (o.small ? 10 : 20), bottom + 26, 13, C.ink, "center", 700); text(o.small ? "Sensors" : "Sensor rail", o.rail + (o.small ? 12 : 22), bottom + 26, 13, C.ink, "left", 800);
    if (gapAt >= 0) text("Gap in the tarp: cold air skips the fruit", o.Rr - 24, 13, o.small ? 11 : 13.5, C.red, "right", 800);
    else if (open && S.resistance.some(x => x >= 1.5)) text("Blocked vents", o.L, TOP - 14, 13.5, C.red, "left", 800); else if (!open) text("Cleared at minute 10", o.L, TOP - 14, 13.5, "#0d7a35", "left", 800);
  }
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (R && tab === "map" && !$("live").hidden) {
      if (playing) { playing.t += dt; const f = Math.min(1, playing.t / playing.len); setTime(playing.from + (playing.to - playing.from) * f); if (f >= 1) { playing = null; playIcon(); } }
      if (!still.matches) step(dt); paint();
    }
    requestAnimationFrame(frame);
  }
  const stopNow = () => S.fix && R.fix ? R.stopFix : R.stop, REST = () => stopNow() > 0 ? stopNow() : Math.min(R.res.steps - 1, 1440), playIcon = () => { const b = $("play"); b.innerHTML = icon(playing ? I.pause : at >= +$("at").max ? I.again : I.play); b.setAttribute("aria-label", playing ? "Pause" : "Play"); };
  function setTime(s) { at = Math.round(s); $("at").value = at; const m = Math.round(at / 12); $("atText").textContent = `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min${Math.abs(at - stopNow()) < 7 ? ": today's rule says stop" : " after start"}`; }
  function replay() { const max = Math.min(R.res.steps - 1, Math.round(6 * 720)); $("at").max = max; if (still.matches) { playing = null; setTime(REST()); } else { setTime(0); dots = []; size(); for (let k = 0; k < 170; k++) step(.05); playing = { t: 0, len: 7, from: 0, to: REST() }; } playIcon(); }

  function drawReads() {
    const box = $("reads"), w = Math.max(300, box.clientWidth), narrow = w < 430, d = R.diag, x0 = narrow ? 84 : 170, colW = (w - x0 - 6) / 3, bar = colW - (narrow ? 34 : 44), cols = [["Air speed", d.rV, v => v <= .8 || v >= 1.2], ["Heat pickup", d.rT, v => v <= .8], ["Useful cooling", d.rU, v => v <= .8]];
    let s = `<text x="0" y="18" font-weight="800" font-size="13.500" fill="${C.ink}">${narrow ? "Minute 5" : "Result at minute 5"}</text>`;
    cols.forEach(([name, vals, out], k) => {
      const x = x0 + k * colW, max = Math.max(2, ...vals.filter(Number.isFinite).map(v => v * 1.05)), px = v => Math.max(0, v) / max * bar;
      s += `<text x="${x}" y="18" font-weight="800" font-size="${narrow ? 12 : 13.5}" fill="${C.ink}">${name}</text><rect x="${x + px(.8)}" y="${TOP - 4}" width="${px(1.2) - px(.8)}" height="${8 * RH + 8}" fill="#dfe6ec"/><line x1="${x}" x2="${x}" y1="${TOP - 4}" y2="${TOP + 8 * RH + 4}" stroke="#b9c6d1"/>`;
      Z.forEach(z => { const v = vals[z], y = TOP + z * RH; if (!Number.isFinite(v)) { s += `<text x="${x + 5}" y="${y + 22}" font-size="13" fill="${C.mute}">none</text>`; return; } const bad = out(v), text = v.toFixed(2) + "×"; s += `<rect x="${x}" y="${y + 8}" width="${Math.max(2, px(v))}" height="${RH - 16}" rx="3" fill="${bad ? C.red : C.blue}"><title>Zone ${z + 1}: ${text} the middle zone</title></rect><text x="${x + px(v) + 5}" y="${y + 22}" font-size="13" font-weight="${bad ? 800 : 600}" fill="${bad ? C.red : C.ink}">${text}</text>`; });
    });
    Z.forEach(z => { const y = TOP + z * RH, l = LABEL[d.labels[z]], bad = d.labels[z] !== "PASS", words = narrow && bad ? "Check" : l[0]; s += `<rect x="0" y="${y + 8}" width="${RH - 16}" height="${RH - 16}" rx="4" fill="${l[1]}"/><text x="${RH - 8}" y="${y + 22}" font-size="13" font-weight="${bad ? 800 : 600}" fill="${bad ? C.ink : C.mute}">${words}</text>`; });
    s += `<text x="${x0}" y="36" font-size="12.500" font-weight="600" fill="${C.mute}">${w < 600 ? "Middle zone = 1×. Grey: within 20%" : "Each zone against the middle zone (1×). Grey: within 20%."}</text><text x="${x0}" y="${TOP + 8 * RH + 26}" font-size="12.500" font-weight="600" fill="${C.mute}">Useful cooling = air speed × heat pickup</text>`;
    box.innerHTML = `<svg viewBox="0 0 ${w} ${H}" preserveAspectRatio="xMinYMin meet" font-family="Mulish, Segoe UI, sans-serif" role="img" aria-label="Readings of the eight zones against the middle zone">${s}</svg>`;
  }

  /* ---------- line charts ---------- */
  function lines(w, h, o) {
    const L = 46, T = 14, B = 40, Rr = o.right || 16, X = v => L + (v - o.x[0]) / (o.x[1] - o.x[0]) * (w - L - Rr), Y = v => T + (o.y[1] - v) / (o.y[1] - o.y[0]) * (h - T - B); let s = "";
    for (const b of o.bands || []) s += `<rect x="${X(b[0])}" y="${T}" width="${X(b[1]) - X(b[0])}" height="${h - T - B}" fill="#e3e9ee"/>`;
    for (const v of o.yt) s += `<line x1="${L}" x2="${w - Rr}" y1="${Y(v)}" y2="${Y(v)}" stroke="${C.line}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="13" fill="${C.mute}">${v}</text>`;
    for (const v of o.xt) s += `<text x="${X(v)}" y="${h - B + 18}" text-anchor="middle" font-size="13" fill="${C.mute}">${v}</text>`;
    if (o.area) s += `<path d="M${o.area.map(p => X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join("L")}Z" fill="#e0641f33"/>`;
    for (const l of o.lines) s += `<path d="M${l.p.filter(p => Number.isFinite(p[1]) && p[0] <= o.x[1]).map(p => X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join("L")}" fill="none" stroke="${l.c}" stroke-width="${l.w || 2}" ${l.d ? `stroke-dasharray="${l.d}"` : ""} opacity="${l.o || 1}"/>`;
    for (const t of o.tags || []) s += `<text x="${X(t[0]) + (t[4] || 0)}" y="${Y(t[1]) + (t[5] || 0)}" font-size="13.500" font-weight="800" fill="${t[3]}">${t[2]}</text>`;
    s += `<text x="${(L + w - Rr) / 2}" y="${h - 4}" text-anchor="middle" font-size="13" font-weight="700" fill="${C.mute}">${o.xl}</text>`;
    return `<svg viewBox="0 0 ${w} ${h}" font-family="Mulish, Segoe UI, sans-serif" role="img" aria-label="${o.label}">${s}</svg>`;
  }
  const range = (a, b, d) => { const r = []; for (let v = a; v <= b + 1e-9; v += d) r.push(+v.toFixed(4)); return r; };
  const width = id => Math.max(320, $(id).clientWidth || 900);
  function drawTime() {
    const r = R.res, end = Math.min(S.hours, Math.max(3, Math.ceil(Math.max(...R.hours.filter(Number.isFinite), 2) * 1.35))), hot = Math.ceil(Math.max(...r.tInit) / 5) * 5, low = Math.min(0, Math.floor(S.tSupply / 5) * 5), slow = R.slow.length && R.slow.length < 8 ? R.slow : [], pts = z => { const p = []; for (let s = 0; s < r.steps && s * 5 / 3600 <= end; s += 24) p.push([s * 5 / 3600, r.mean[s * 8 + z]]); return p; };
    const avg = []; for (let s = 0; s < R.ref.steps && s * 5 / 3600 <= end; s += 24) avg.push([s * 5 / 3600, P.sum(Z.map(z => R.ref.mean[s * 8 + z])) / 8]);
    const w = width("cool"), tags = slow.length ? [[end * .36, r.mean[Math.round(end * .36 * 720) * 8 + slow[0]], cap(zonesText(slow)), C.red, 6, -8]] : [];
    $("cool").innerHTML = `<div class="key"><span><i style="border-color:${C.blue}"></i>${slow.length ? "Other zones" : "Each zone"}</span>${slow.length ? `<span><i style="border-color:${C.red}"></i>${cap(zonesText(slow))}</span>` : ""}<span><i style="border-top-style:dashed;border-color:${C.ink}"></i>Healthy load, average</span></div>` + lines(w, 330, { x: [0, end], y: [low, hot], xt: range(0, end, end > 12 ? 2 : end > 5 ? 1 : .5), yt: range(low, hot, 5), xl: "Hours since the fan started", label: "Fruit temperature by zone over time", tags,
      lines: [...Z.filter(z => !slow.includes(z)).map(z => ({ p: pts(z), c: C.blue, o: .75 })), { p: avg, c: C.ink, d: "7 5" }, ...slow.map(z => ({ p: pts(z), c: C.red, w: 3.5 }))] });
    const s = R.stop, warm = Z.reduce((a, z) => R.never.mean[s * 8 + z] > R.never.mean[s * 8 + a] ? z : a, 0);
    $("timeSay").textContent = s > 0 ? `Today's rule, with one return-air reading, says stop after ${(s / 720).toFixed(1)} hours. At that moment the warmest zone is zone ${warm + 1}, at ${R.never.mean[s * 8 + warm].toFixed(1)} °C.` : "This run is too short for the return-air reading to say stop.";
    const o = R.obs, rows = z => o.tReturn.map((x, k) => [k * 5 / 60, x[z]]), flat = o.tReturn.flat().filter(Number.isFinite), top = Math.ceil(Math.max(...flat) / 5) * 5, bottom = Math.min(0, Math.floor(Math.min(...flat) / 5) * 5), bad = R.diag.flagged;
    $("open").innerHTML = `<div class="key"><span><i style="border-color:${C.blue}"></i>${bad.length && bad.length < 8 ? "Zones that pass" : "Each zone"}</span>${bad.length ? `<span><i style="border-color:${C.red}"></i>Flagged: ${zonesText(bad)}</span>` : ""}</div>` + lines(w, 300, { x: [0, 10], y: [bottom, top], bands: [[1, 5]], xt: range(0, 10, 1), yt: range(bottom, top, 5), xl: "Minutes since the fan started", label: "Return air temperature by zone in the first ten minutes", lines: [...Z.filter(z => !bad.includes(z)).map(z => ({ p: rows(z), c: C.blue, o: .6, w: 1.5 })), ...bad.map(z => ({ p: rows(z), c: C.red, w: 2.5 }))] });
  }
  function drawFails() {
    if ($("fails").innerHTML) return; const says = lightText;
    $("fails").innerHTML = "<table><tr><th>Case</th><th>Light, air readings only</th><th>Light, with one fruit reading per zone</th><th>What really happens</th><th class='n'>Slowest zone</th></tr>" + HARD.map(n => { const c = P.CASES[n], a = P.evaluate(c.cfg, c.sens, false), b = P.evaluate(c.cfg, c.sens, true), wrong = r => ({ right: "good-t", partly: "part-t", wrong: "bad-t" }[P.grade(r, c.sens)[0]]); return `<tr><td>${CASE[n][0]}</td><td class="${wrong(a)}">${says(a)}</td><td class="${wrong(b)}">${says(b)}</td><td>${a.slow.length === 8 ? "Every zone cools over 10% slower" : a.slow.length ? cap(zonesText(a.slow)) + (a.slow.length > 1 ? " cool" : " cools") + " over 10% slower" : "Every zone cools normally"}</td><td class="n">${Math.max(...a.ratio).toFixed(2)}×</td></tr>`; }).join("") + "</table><p style='margin:8px 0 0;font-size:13px;color:#5a6b7a'>Green: right. Brown: partly right. Red: a false alarm or a missed fault. Over all 13 cases the eight sensors are right 7 times, partly right 3 and wrong 3. With the fruit reading: 9, 3 and 1.</p>";
  }
  function drawRepeat() {
    const [c, s0] = inputs(), s = Object.assign({}, s0, S.errors ? {} : { sigmaT: .1, sigmaV: .05, biasSigma: 0 }), n = Array(8).fill(0); let any = 0;
    for (let seed = 0; seed < 100; seed++) { let f = []; try { f = P.evaluate(c, Object.assign({}, s, { seed }), S.fruit, S.errors ? S.fruitSigma : 1).diag.flagged; } catch (e) { continue; } f.forEach(z => n[z]++); any += f.length > 0; }
    $("runs").textContent = any; const w = width("repeat"), h = 250, bw = (w - 50) / 8; let g2 = "";
    for (const v of [0, 25, 50, 75, 100]) g2 += `<line x1="44" x2="${w}" y1="${210 - v * 1.85}" y2="${210 - v * 1.85}" stroke="${C.line}"/><text x="38" y="${214 - v * 1.85}" text-anchor="end" font-size="13" fill="${C.mute}">${v}%</text>`;
    n.forEach((v, z) => { const x = 50 + z * bw; g2 += `<rect x="${x + bw * .22}" y="${210 - v * 1.85}" width="${bw * .56}" height="${v * 1.85}" rx="3" fill="${v ? C.red : C.blue}"/><text x="${x + bw / 2}" y="${203 - v * 1.85}" text-anchor="middle" font-size="14" font-weight="800" fill="${C.ink}">${v}%</text><text x="${x + bw / 2}" y="232" text-anchor="middle" font-size="13" fill="${C.mute}">${w < 500 ? "Z" : "Zone "}${z + 1}</text>`; });
    $("repeat").innerHTML = `<svg viewBox="0 0 ${w} ${h}" font-family="Mulish, Segoe UI, sans-serif" role="img" aria-label="Share of 100 runs in which each zone is flagged">${g2}</svg>`;
  }
  function drawProof() {
    if ($("bench").innerHTML) return;
    $("bench").innerHTML = [.05, .2, .35].map((speed, k) => { const m = MEASURED.map(r => [r[0] / 60, r[1 + 2 * k], r[2 + 2 * k]]), last12 = m.slice(-12), air = P.sum(last12.map(r => r[1] + r[2])) / 24, p = P.predict(speed, (m[0][1] + m[0][2]) / 2, air).filter(r => r.h <= 16);
      return `<div class="chart"><b>${speed.toFixed(2)} m/s</b>` + lines(380, 240, { x: [0, 16], y: [-1, 8], xt: range(0, 16, 4), yt: range(0, 8, 2), xl: "Hours", label: `Measured and modelled fruit temperature at ${speed} metres per second`, area: [...p.map(r => [r.h, r.outlet]), ...p.slice().reverse().map(r => [r.h, r.inlet])], lines: [{ p: p.map(r => [r.h, r.mean]), c: C.orange, w: 2.5 }, { p: m.map(r => [r[0], r[1]]), c: C.blue }, { p: m.map(r => [r[0], r[2]]), c: C.blue, d: "3 3" }] }) + "</div>"; }).join("");
  }
  function drawZoneTable() {
    const d = R.diag;
    $("zoneTable").innerHTML = `<table><tr><th>Zone</th><th>Result at minute 5</th><th>Against the fruit in the model</th><th class="n">Air speed (m/s)</th><th class="n">${S.fruit ? "Heat pickup (share of the fruit-to-air gap)" : "Heat pickup (°C)"}</th><th class="n">Time to cool if left alone (h)</th><th class="n">Against healthy</th></tr>` + Z.map(z => `<tr class="${d.labels[z] !== "PASS" ? "bad" : ""}"><td>Zone ${z + 1}${z === 0 ? " (top)" : z === 7 ? " (base)" : ""}</td><td>${LABEL[d.labels[z]][0]}</td><td class="${VERDICT[R.verdicts[z]][1]}">${VERDICT[R.verdicts[z]][0]}</td><td class="n">${Number.isFinite(d.v[z]) ? d.v[z].toFixed(2) : "none"}</td><td class="n">${Number.isFinite(d.dT[z]) ? d.dT[z].toFixed(2) : "none"}</td><td class="n">${Number.isFinite(R.hours[z]) ? R.hours[z].toFixed(2) : "not reached"}</td><td class="n">${Number.isFinite(R.ratio[z]) ? R.ratio[z].toFixed(2) + "×" : ""}</td></tr>`).join("") + "</table>";
  }
  function drawEdit() {
    $("zoneEdit").innerHTML = "<table><tr><th>Zone</th>" + ZONE_INPUTS.map(c => `<th>${c[1]}</th>`).join("") + "<th>Sensors working</th></tr>" + Z.map(z => `<tr><td>Zone ${z + 1}</td>` + ZONE_INPUTS.map(c => `<td><input type="number" data-k="${c[0]}" data-z="${z}" min="${c[2]}" max="${c[3]}" step="${c[4]}" value="${+S[c[0]][z].toFixed(2)}" aria-label="${c[1]}, zone ${z + 1}"></td>`).join("") + `<td><input type="checkbox" data-k="works" data-z="${z}" ${S.works[z] ? "checked" : ""} aria-label="Sensors working, zone ${z + 1}"></td></tr>`).join("") + "</table>";
  }
  function drawSliders() {
    $("sliders").innerHTML = SLIDERS.map(s => s.length === 1 ? `<h2 style="margin-top:16px">${s[0]}</h2>` : s.length === 2 ? `<label class="tick"><input type="checkbox" data-s="${s[0]}" ${S[s[0]] ? "checked" : ""}><span>${s[1]}</span></label>` : `<label class="sl"><span>${s[1]}</span><output>${S[s[0]]}</output><input type="range" data-s="${s[0]}" min="${s[2]}" max="${s[3]}" step="${s[4]}" value="${S[s[0]]}"></label>`).join("");
  }
  function drawCases() {
    $("cases").innerHTML = MAIN.map(n => `<button data-case="${n}" aria-pressed="${n === current}">${icon(I[CASE[n][1]])}${CASE[n][0]}</button>`).join("");
    $("more").innerHTML = '<option value="">Eight more cases…</option>' + Object.keys(CASE).filter(n => !MAIN.includes(n)).map(n => `<option value="${n}" ${n === current ? "selected" : ""}>${CASE[n][0]}</option>`).join(""); $("about").textContent = current === "own" ? "Your own settings." : CASE[current][2]; $("more").className = MAIN.includes(current) || current === "own" ? "" : "on";
  }
  const TABS = [["map", "Demo"], ["time", "Over time"], ["fails", "Where it fails"], ["repeat", "Repeat 100 times"], ["proof", "Evidence"]];
  function drawTab() {
    $("tabs").innerHTML = TABS.map(t => `<button role="tab" data-tab-to="${t[0]}" aria-selected="${t[0] === tab}">${t[1]}</button>`).join("");
    document.querySelectorAll("section[data-tab]").forEach(s => { s.hidden = s.dataset.tab !== tab; });
    const top = tab !== "fails" && tab !== "proof"; $("verdictRow").hidden = !top; $("kpis").hidden = !top;
    if (tab === "map") { size(); drawReads(); drawZoneTable(); } if (tab === "time") drawTime(); if (tab === "fails") drawFails(); if (tab === "repeat") { $("runs").textContent = "…"; setTimeout(drawRepeat, 30); } if (tab === "proof") drawProof();
  }
  function choose(n) { load(n); drawCases(); drawSliders(); drawEdit(); $("fruit").checked = S.fruit; $("errors").checked = S.errors; dots = []; compute(); }
  const changed = () => { current = "own"; drawCases(); compute(true); const max = Math.min(R.res.steps - 1, 4320); $("at").max = max; if (at > max) setTime(max); };
  const save = (name, type, body) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

  document.addEventListener("click", e => { const c = e.target.closest("[data-case]"), t = e.target.closest("[data-tab-to]"); if (c) choose(c.dataset.case); if (t) { tab = t.dataset.tabTo; drawTab(); } if (e.target.closest("#fix")) { S.fix = !S.fix; drawTop(); replay(); } });
  $("more").addEventListener("change", e => { if (e.target.value) choose(e.target.value); });
  $("fruit").addEventListener("change", e => { S.fruit = e.target.checked; compute(true); });
  $("errors").addEventListener("change", e => { S.errors = e.target.checked; compute(true); });
  $("reset").addEventListener("click", () => choose(current === "own" ? "normal" : current));
  $("sliders").addEventListener("input", e => { const k = e.target.dataset.s; if (!k) return; if (["sigmaT", "sigmaV", "biasSigma", "fruitSigma", "seed"].includes(k)) { S.errors = true; $("errors").checked = true; } S[k] = e.target.type === "checkbox" ? e.target.checked : +e.target.value; const o = e.target.parentNode.querySelector("output"); if (o) o.textContent = e.target.value; changed(); });
  $("zoneEdit").addEventListener("change", e => { const k = e.target.dataset.k, z = +e.target.dataset.z; if (!k) return; if (k === "works") S.works[z] = e.target.checked; else { const c = ZONE_INPUTS.find(x => x[0] === k), v = Math.min(c[3], Math.max(c[2], +e.target.value || c[2])); e.target.value = v; S[k][z] = v; } changed(); });
  $("at").addEventListener("input", e => { playing = null; setTime(+e.target.value); playIcon(); });
  $("play").addEventListener("click", () => { const max = +$("at").max; if (playing) playing = null; else { const from = at >= max ? 0 : at; playing = { t: 0, len: Math.max(1, (max - from) / 1440 * 7), from, to: max }; } playIcon(); });
  $("csv").addEventListener("click", () => { const o = R.obs, r = R.res, rows = ["# SIMULATED / ILLUSTRATIVE - NOT FIELD-VALIDATED", "t_s,zone,speed_m_s,t_return_C,t_supply_C,t_produce_mean_C,heat_removal_W"]; for (let i = 0; i < o.count; i++) for (const z of Z) rows.push([i * 5, z + 1, o.v[i][z].toFixed(4), o.tReturn[i][z].toFixed(3), o.tSupply[i].toFixed(3), r.mean[i * 8 + z].toFixed(3), r.q[i * 8 + z].toFixed(1)].join()); save("precool_pulse_timeseries.csv", "text/csv", rows.join("\n")); });
  $("json").addEventListener("click", () => save("precool_pulse_run.json", "application/json", JSON.stringify({ label: "SIMULATED / ILLUSTRATIVE - NOT FIELD-VALIDATED", status: R.diag.status, zone_labels: R.diag.labels, truly_slow_zones: R.slow.map(z => z + 1), seven_eighths_time_h: R.hours.map(x => Number.isFinite(x) ? +x.toFixed(3) : null), inputs: { physics: inputs()[0], sensors: inputs()[1], fruit_reading: S.fruit, fruit_reading_error_C: S.fruitSigma } }, null, 2)));
  let wait; window.addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(() => { if (R) drawTab(); }, 120); });
  choose("blockage"); requestAnimationFrame(frame);
})();
