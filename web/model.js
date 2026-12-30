/* PreCool Pulse model for the browser: the same rules as physics.py, sensing.py, detect.py and scenarios.py.
   Random sensor errors use numpy's generator (PCG64 and ziggurat), so a seed gives the same readings in both. */
(function (root) {
  "use strict";
  const RHO = 1.27, CP_AIR = 1006, MU = 1.72e-5, K_AIR = 0.0243, PR = 0.71, H_FG = 2.5e6, P_ATM = 101325;
  const N = 8;
  const BASE = { nZones: 8, nCells: 5, tSupply: 2, tInit: 27, mass: 100, cp: 3700, d: 0.07, rho: 1000, k: 0.5, area: 0.25, flow: 0.1,
    dp: 150, fanFactor: 2, fanHealth: 1, resistance: 1, gap: 0, gapCd: 0.6, bypass: 0, transpiration: 0, rh: 0.9, dt: 5, duration: 43200 };
  const SENS = { jet: 1, mix: 0, sigmaT: 0.1, sigmaV: 0.05, gain: 1, biasSigma: 0, lag: 10, failed: [], maxTime: 600, seed: 0 };
  const each = (v, n) => Array.isArray(v) ? v.slice() : Array(n).fill(v);
  const sum = a => { let s = 0; for (const x of a) s += x; return s; };
  const median = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const pSat = t => 610.94 * Math.exp(17.625 * t / (t + 243.04));

  /* ---- numpy.random.default_rng(seed).standard_normal ---- */
  const zig = (() => {
    const r = 3.6541528853610088, v = 0.00492867323399, m = 4503599627370496, k = Array(256), w = Array(256), f = Array(256);
    let dn = r, tn = r; const q = v / Math.exp(-0.5 * dn * dn);
    k[0] = dn / q * m; k[1] = 0; w[0] = q / m; w[255] = dn / m; f[0] = 1; f[255] = Math.exp(-0.5 * dn * dn);
    for (let i = 254; i >= 1; i--) { dn = Math.sqrt(-2 * Math.log(v / dn + Math.exp(-0.5 * dn * dn))); k[i + 1] = dn / tn * m; tn = dn; f[i] = Math.exp(-0.5 * dn * dn); w[i] = dn / m; }
    return { k, w, f, r };
  })();
  function generator(seed) {
    const M32 = 0xffffffff, u = x => x >>> 0, mul = (a, b) => u(Math.imul(a, b));
    let hc = 0x43b0d7e5;
    const hash = x => { x = u(x ^ hc); hc = mul(hc, 0x931e8875); x = mul(x, hc); return u(x ^ (x >>> 16)); };
    const mix = (x, y) => { const z = u(mul(0xca01f9dd, x) - mul(0x4973f715, y)); return u(z ^ (z >>> 16)); };
    const words = seed > M32 ? [u(seed), Math.floor(seed / 4294967296)] : [seed], pool = [0, 1, 2, 3].map(i => hash(words[i] || 0));
    for (let s = 0; s < 4; s++) for (let d = 0; d < 4; d++) if (s !== d) pool[d] = mix(pool[d], hash(pool[s]));
    let hb = 0x8b51f9dd; const out = [];
    for (let i = 0; i < 8; i++) { let x = u(pool[i % 4] ^ hb); hb = mul(hb, 0x58f38ded); x = mul(x, hb); out.push(BigInt(u(x ^ (x >>> 16)))); }
    const w64 = i => out[2 * i] | (out[2 * i + 1] << 32n), MASK = (1n << 128n) - 1n, L = (1n << 64n) - 1n, MULT = 0x2360ED051FC65DA44385DF649FCCF645n;
    const inc = ((((w64(2) << 64n) | w64(3)) << 1n) | 1n) & MASK;
    let state = inc; state = ((state + ((w64(0) << 64n) | w64(1))) * MULT + inc) & MASK;
    const next = () => { state = (state * MULT + inc) & MASK; const rot = state >> 122n, x = ((state >> 64n) ^ state) & L; return ((x >> rot) | (x << ((64n - rot) & 63n))) & L; };
    const unit = () => Number(next() >> 11n) / 9007199254740992;
    const normal = () => {
      for (;;) {
        const r = next(), lo = Number(r & 0x1ffn), i = lo & 255, neg = lo >> 8, a = Number((r >> 9n) & 0xfffffffffffffn);
        const x = neg ? -a * zig.w[i] : a * zig.w[i];
        if (a < zig.k[i]) return x;
        if (i === 0) for (;;) {
          const xx = -Math.log1p(-unit()) / zig.r, yy = -Math.log1p(-unit());
          if (yy + yy > xx * xx) return (Math.floor(a / 256) & 1) ? -(zig.r + xx) : zig.r + xx;
        } else if ((zig.f[i - 1] - zig.f[i]) * unit() + zig.f[i] < Math.exp(-0.5 * x * x)) return x;
      }
    };
    return { normal, normals: n => Array.from({ length: n }, normal) };
  }

  /* ---- air split between the zones ---- */
  function airflow(c) {
    const n = c.nZones, mD = RHO * c.flow, r = each(c.resistance, n).map(x => c.dp / (mD * mD) * x), gc = each(c.gap, n).map(x => c.gapCd * x * Math.sqrt(2 * RHO));
    const g = sum(r.map(x => 1 / Math.sqrt(x))) + sum(gc), pMax = c.fanHealth * c.dp / (1 - 1 / (c.fanFactor * c.fanFactor)), mMax = c.fanFactor * n * mD;
    const dp = pMax / (1 + pMax * g * g / (mMax * mMax)), by = each(c.bypass, n), through = r.map(x => Math.sqrt(dp / x));
    return { dp, through, contact: through.map((m, z) => m * (1 - by[z])), around: through.map((m, z) => m * by[z]), gap: gc.map(x => x * Math.sqrt(dp)) };
  }
  function effectiveness(c, contact) {
    return contact.map(m => {
      if (!(m > 0)) return 0;
      const re = RHO * (m / (RHO * c.area)) * c.d / MU, h = (2 + 1.1 * Math.pow(PR, 1 / 3) * Math.pow(re, 0.6)) * K_AIR / c.d;
      const uo = 1 / (1 / h + (c.d / 2) / (5 * c.k)), ua = uo * 6 / (c.rho * c.d) * c.mass / c.nCells;
      return 1 - Math.exp(-ua / (m * CP_AIR));
    });
  }

  const faultFree = c => Object.assign({}, c, { resistance: 1, gap: 0, bypass: 0, fanHealth: 1 });

  /* ---- cooling of the load; with fixMinute, every fault is removed at that minute ---- */
  function simulate(input, keepCells, fixMinute) {
    const c = Object.assign({}, BASE, input), n = c.nZones, K = c.nCells, steps = Math.round(c.duration / c.dt), air = airflow(c), after = fixMinute == null ? null : airflow(faultFree(c)), fixStep = fixMinute == null ? Infinity : fixMinute * 60 / c.dt;
    const tInit = each(c.tInit, n), cell = c.mass / K * c.cp;
    let contact = air.contact, cap = contact.map(m => m * CP_AIR), eff = effectiveness(c, contact);
    if (Math.max(...cap.map((x, z) => x * eff[z])) * c.dt / cell > 0.2) throw new Error("the airflow is too high for so little produce in each zone; add produce or lower the airflow");
    const temp = new Float64Array(n * K), mean = new Float64Array(steps * n), out = new Float64Array(steps * n), q = new Float64Array(steps * n), ql = new Float64Array(steps * n);
    const cells = keepCells ? new Float64Array(steps * n * K) : null;
    for (let z = 0; z < n; z++) for (let k = 0; k < K; k++) temp[z * K + k] = tInit[z];
    const wet = c.transpiration > 0, pIn = c.rh * pSat(c.tSupply);
    for (let s = 0; s < steps; s++) {
     if (s === fixStep) { contact = after.contact; cap = contact.map(m => m * CP_AIR); eff = effectiveness(c, contact); }
     for (let z = 0; z < n; z++) {
      let t = c.tSupply, qz = 0, m = 0, pv = pIn;
      for (let k = 0; k < K; k++) {
        const i = z * K + k; m += temp[i]; if (cells) cells[(s * n + z) * K + k] = temp[i];
        const rise = eff[z] * (temp[i] - t), qc = cap[z] * rise;
        if (wet) {
          const ps = pSat(temp[i]); let water = contact[z] > 0 ? c.transpiration * c.mass / K * Math.max(0, ps - pv) : 0;
          const now = 0.622 * pv / (P_ATM - pv), lim = Math.max(ps, pv);
          water = Math.min(water, contact[z] * (0.622 * lim / (P_ATM - lim) - now));
          const w = now + water / Math.max(contact[z], 1e-12); pv = w * P_ATM / (0.622 + w);
          ql[s * n + z] += H_FG * water; temp[i] -= H_FG * water * c.dt / cell;
        }
        temp[i] -= qc * c.dt / cell; t += rise; qz += qc;
      }
      mean[s * n + z] = m / K; out[s * n + z] = t; q[s * n + z] = qz;
     }
    }
    const final = tInit.map((_, z) => { let s = 0; for (let k = 0; k < K; k++) s += temp[z * K + k]; return s / K; });
    return { c, n, steps, air, after, fixStep, tInit, mean, out, q, ql, cells, final };
  }
  const cache = new Map();
  function cooled(c) { const key = JSON.stringify(c); if (!cache.has(key)) { if (cache.size > 40) cache.clear(); cache.set(key, simulate(c)); } return cache.get(key); }
  const sevenEighths = r => r.tInit.map((t0, z) => { const goal = r.c.tSupply + (t0 - r.c.tSupply) / 8; for (let s = 0; s < r.steps; s++) if (r.mean[s * r.n + z] <= goal) return s * r.c.dt; return Infinity; });

  /* ---- what the sensor rail would read ---- */
  function observe(r, sens) {
    const s = Object.assign({}, SENS, sens), c = r.c, n = r.n, a = r.air, count = Math.min(r.steps, Math.ceil(s.maxTime / c.dt));
    const cold = a.around.map((m, z) => m + s.jet * a.gap[z]), g = s.mix;
    const mixed = x => x.map((v, z) => (1 - 2 * g) * v + g * (x[Math.max(0, z - 1)] + x[Math.min(n - 1, z + 1)]));
    const flow = mixed(a.contact.map((m, z) => m + cold[z])), vTrue = flow.map(f => f / (RHO * c.area));
    const rng = generator(s.seed); rng.normals(n);
    const bias = rng.normals(n).map(x => s.biasSigma * x), gain = each(s.gain, n), alpha = s.lag === 0 ? 1 : 1 - Math.exp(-c.dt / s.lag);
    const v = [], tr = []; let state = Array(n).fill(c.tSupply);
    for (let i = 0; i < count; i++) {
      const heat = mixed(a.contact.map((m, z) => m * r.out[i * n + z] + cold[z] * c.tSupply));
      state = state.map((x, z) => x + alpha * ((flow[z] > 0 ? heat[z] / flow[z] : c.tSupply) - x)); tr.push(state);
    }
    for (let i = 0; i < count; i++) v.push(vTrue.map((x, z) => x * gain[z] + bias[z] + s.sigmaV * rng.normal()));
    for (let i = 0; i < count; i++) tr[i] = tr[i].map(x => x + s.sigmaT * rng.normal());
    const ts = Array.from({ length: count }, () => c.tSupply + s.sigmaT * rng.normal());
    for (const z of s.failed) for (let i = 0; i < count; i++) { v[i][z] = NaN; tr[i][z] = NaN; }
    return { dt: c.dt, count, v, tReturn: tr, tSupply: ts, vTrue };
  }

  /* ---- the rule that names the zone ---- */
  function diagnose(o, baseline, pulp) {
    const n = o.v[0].length, use = []; for (let i = 0; i < o.count; i++) if (i * o.dt >= 60 && i * o.dt <= 300) use.push(i);
    const avg = f => { let s = 0; for (const i of use) s += f(i); return s / use.length; }, zones = [...Array(n).keys()];
    const v = zones.map(z => avg(i => o.v[i][z])); let dT = zones.map(z => avg(i => o.tReturn[i][z] - o.tSupply[i]));
    if (pulp) { const ts = avg(i => o.tSupply[i]); if (pulp.some(p => p - ts <= 0)) throw new Error("a fruit reading came out colder than the supply air; lower its error or warm the load"); dT = dT.map((x, z) => x / (pulp[z] - ts)); }
    const uci = v.map((x, z) => x * dT[z]), ok = uci.map(Number.isFinite);
    if (!ok.some(Boolean)) throw new Error("every zone sensor has failed");
    const ratio = a => { const m = median(a.filter((_, z) => ok[z])); return a.map(x => m > 0 ? x / m : NaN); }, rV = ratio(v), rT = ratio(dT), rU = ratio(uci);
    const labels = zones.map(z => { if (!ok[z]) return "SENSOR FAULT"; const lv = rV[z] <= 0.8, hv = rV[z] >= 1.2, lt = rT[z] <= 0.8; return lv && lt ? "DEAD ZONE OR SENSOR" : hv && lt ? "BYPASS-LIKE" : lv ? "RESTRICTED-LIKE" : lt ? "LOW HEAT PICKUP" : "PASS"; });
    const good = uci.filter((_, z) => ok[z]), total = sum(good) / good.length * n, batchLow = baseline != null && total < 0.85 * baseline, flagged = zones.filter(z => labels[z] !== "PASS");
    return { status: flagged.length ? "CHECK ZONE" : batchLow ? "BATCH LOW" : "PASS", labels, flagged, batchLow, v, dT, uci, rV, rT, rU, total,
      uciOnly: zones.filter(z => ok[z] && rU[z] <= 0.8), tempOnly: zones.filter(z => ok[z] && rT[z] <= 0.8), speedOnly: zones.filter(z => ok[z] && Math.abs(rV[z] - 1) >= 0.2) };
  }

  function evaluate(input, sensIn, fruit, fruitSigma) {
    const c = Object.assign({}, BASE, input), s = Object.assign({}, SENS, sensIn), res = cooled(c), ref = cooled(faultFree(c)), sig = fruitSigma == null ? 1 : fruitSigma;
    const reading = (r, seed) => { const e = generator(seed).normals(r.n); return r.tInit.map((t, z) => t + sig * e[z]); };
    const earlier = cooled(Object.assign(faultFree(c), { tInit: BASE.tInit }));
    const stored = diagnose(observe(earlier, { seed: s.seed + 777, sigmaT: s.sigmaT, sigmaV: s.sigmaV }), null, fruit ? reading(earlier, s.seed + 20777) : null).total;
    const obs = observe(res, s), diag = diagnose(obs, stored, fruit ? reading(res, s.seed + 10000) : null), t = sevenEighths(res), t0 = sevenEighths(ref);
    const left = r => r.tInit.map((x, z) => { const g = x - r.c.tSupply; return g !== 0 ? (r.final[z] - r.c.tSupply) / g : 0; }), l = left(res), l0 = left(ref);
    const slow = t.map((x, z) => (Number.isFinite(t0[z]) ? x > 1.1 * t0[z] : l[z] > 1.1 * l0[z]) ? z : -1).filter(z => z >= 0);
    const verdicts = diag.labels.map((_, z) => { const f = diag.flagged.includes(z), w = slow.includes(z); return f && w ? "hit" : f ? "false" : w && diag.batchLow ? "batch" : w ? "missed" : "ok"; });
    return { res, ref, obs, diag, hours: t.map(x => x / 3600), ratio: t.map((x, z) => x / t0[z]), slow, verdicts };
  }

  /* The one return-air reading an operator has today: all the air that comes back, mixed. */
  function tunnelReturn(r) {
    const out = new Float64Array(r.steps);
    for (let s = 0; s < r.steps; s++) {
      const a = s < r.fixStep ? r.air : r.after; let heat = (sum(a.around) + sum(a.gap)) * r.c.tSupply;
      for (let z = 0; z < r.n; z++) heat += r.out[s * r.n + z] * a.contact[z];
      out[s] = heat / (sum(a.through) + sum(a.gap));
    }
    return out;
  }
  const opening = r => { const t = tunnelReturn(r); let s = 0, n = 0; for (let i = 0; i < r.steps; i++) if (i * r.c.dt >= 60 && i * r.c.dt <= 300) { s += t[i]; n++; } return s / n; };
  const stopStep = r => { const t = tunnelReturn(r), goal = r.c.tSupply + (t[0] - r.c.tSupply) / 8; return t.findIndex(x => x <= goal); };

  /* right = the true place or cause of a fault that matters, or a pass when nothing is wrong; partly = a true but inexact warning;
     wrong = a missed fault or a false alarm. The same rule as verdict() in study.py. */
  function grade(r, sensIn) {
    const c = r.res.c, s = Object.assign({}, SENS, sensIn), d = r.diag, dead = s.failed.length, real = d.flagged.filter(z => d.labels[z] !== "SENSOR FAULT"), slow = r.slow.length;
    const res = each(c.resistance, r.res.n), gap = each(c.gap, r.res.n), by = each(c.bypass, r.res.n), cause = res.map((x, z) => x >= 1.5 || gap[z] > 0 || by[z] >= 0.1 ? z : -1).filter(z => z >= 0);
    const missed = cause.filter(z => !real.includes(z)), extra = real.filter(z => !cause.includes(z));
    if (!cause.length) {
      if (d.status === "BATCH LOW") return slow ? ["right", ""] : ["wrong", "The load cools normally."];
      if (real.length) return ["wrong", "This is a false alarm."];
      if (slow) return ["wrong", "It misses the slow cooling."];
      return dead ? ["right", "The cooling is fine. The sensors are at fault, and it says so."] : ["right", ""];
    }
    if (!real.length) return d.batchLow ? ["partly", "It sees a slow load but cannot name the zone."] : slow ? ["wrong", "It misses the fault."] : ["right", "This fault hardly slows the cooling."];
    if (missed.length === cause.length) return d.batchLow ? ["partly", "It sees a slow load but names the wrong zone."] : ["wrong", "It names the wrong zone."];
    if (extra.length) return ["partly", "It also names a zone that has no fault of its own."];
    if (missed.length) return ["partly", "It does not name every faulty zone."];
    return slow ? ["right", ""] : ["partly", "The fault is real but hardly slows the cooling."];
  }

  const one = (z, v, other) => { const a = Array(N).fill(other); a[z] = v; return a; };
  function warmTwin() {
    const m = airflow(BASE).through[3], bed = x => 1 - Math.pow(1 - effectiveness(BASE, [x])[0], BASE.nCells);
    return one(3, 2 + 25 * bed(m) / (0.6 * bed(m * 0.6)), 27);
  }
  const CASES = {
    normal: { cfg: {}, sens: {} },
    blockage: { cfg: { resistance: one(4, 9, 1) }, sens: {} },
    bypass_gap: { cfg: { gap: one(0, 0.1, 0) }, sens: {} },
    weak_fan: { cfg: { fanHealth: 0.5 }, sens: {} },
    package_bypass: { cfg: { bypass: one(2, 0.5, 0) }, sens: {} },
    warm_twin: { cfg: { bypass: one(3, 0.4, 0), tInit: warmTwin() }, sens: {} },
    cool_pallet: { cfg: { tInit: one(5, 20, 27) }, sens: {} },
    bypass_gap_small: { cfg: { gap: one(0, 0.01, 0) }, sens: {} },
    mixed_return: { cfg: { gap: one(0, 0.1, 0) }, sens: { mix: 0.3 } },
    jet_missed: { cfg: { gap: one(0, 0.1, 0) }, sens: { jet: 0 } },
    sensor_gain_drift: { cfg: {}, sens: { gain: one(6, 0.6, 1) } },
    sensor_dead: { cfg: {}, sens: { failed: [6] } },
    evaporation: { cfg: { transpiration: 5e-10 }, sens: {} }
  };

  /* ---- the published orange-cooling check (benchmark.py) ---- */
  function predict(speed, tStart, tAir) {
    const r = simulate({ nZones: 1, nCells: 15, area: 1, flow: speed, tSupply: tAir, tInit: tStart, mass: 540 * 1.2, d: 0.08, cp: 3850, k: 0.55, rho: 960, dt: 10, duration: 27 * 3600 }, true), rows = [];
    for (let s = 0; s < r.steps; s += 60) rows.push({ h: s * 10 / 3600, inlet: r.cells[s * 15], outlet: r.cells[s * 15 + 14], mean: r.mean[s] });
    return rows;
  }
  const api = { BASE, SENS, CASES, generator, airflow, simulate, observe, diagnose, evaluate, predict, sum, faultFree, sevenEighths, opening, stopStep, grade };
  if (typeof module !== "undefined") module.exports = api; else root.PreCool = api;
})(this);
