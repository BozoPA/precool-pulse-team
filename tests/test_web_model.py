"""The web demo repeats the model in JavaScript. With the same seed it must give the same answers as the Python version."""
import json
import shutil
import subprocess
from dataclasses import replace
from pathlib import Path

import numpy as np
import pytest

from precool_pulse import benchmark
from precool_pulse.physics import Config
from precool_pulse.scenarios import SCENARIOS, evaluate, run
from precool_pulse.response import opening_return, run_with_fix, slowest_zone_hours, stop_index
from precool_pulse.sensing import SensorConfig
from precool_pulse.study import verdict

MODEL = Path(__file__).resolve().parent.parent / "web" / "model.js"
CUSTOM = [
    (dict(tSupply=4, mass=160, flow=0.14, fanHealth=0.8, duration=28800, resistance=[1, 1, 3, 1, 1, 1, 12, 1], gap=[0, .03, 0, 0, 0, 0, 0, 0],
          bypass=[0, 0, 0, .2, 0, 0, 0, 0], tInit=[25, 26, 27, 28, 29, 30, 24, 27]), dict(mix=.1, jet=1.5, sigmaT=.3, sigmaV=.02, biasSigma=.05, seed=42)),
    (dict(tSupply=0, mass=300, flow=0.05, duration=14400, transpiration=5e-10, resistance=[1, 1, 1, 1, 1, 1, 1, 30]), dict(biasSigma=.11, failed=[2], seed=99999)),
]
SCRIPT = """
const P = require(process.argv[1]), custom = JSON.parse(process.argv[2]), out = {};
const pack = r => ({ status: r.diag.status, labels: r.diag.labels, low: r.diag.batchLow, v: r.diag.v, dT: r.diag.dT, rU: r.diag.rU, hours: r.hours.map(x => Number.isFinite(x) ? x : -1),
  slow: r.slow, dp: r.res.air.dp, contact: P.sum(r.res.air.contact), latent: P.sum(r.res.ql), verdicts: r.verdicts, uciOnly: r.diag.uciOnly, tempOnly: r.diag.tempOnly, speedOnly: r.diag.speedOnly });
for (const n of Object.keys(P.CASES)) for (const seed of [0, 7]) for (const f of [false, true])
  out[n + seed + f] = pack(P.evaluate(P.CASES[n].cfg, Object.assign({ seed }, P.CASES[n].sens), f));
custom.forEach(([c, s], i) => { out["custom" + i] = pack(P.evaluate(c, s, true, 2)); });
out.normals = [0, 1, 20777, 109999].map(s => P.generator(s).normals(20000));
out.grade = {}; for (const n of Object.keys(P.CASES)) out.grade[n] = [false, true].map(f => P.grade(P.evaluate(P.CASES[n].cfg, P.CASES[n].sens, f), P.CASES[n].sens)[0]);
out.fix = {}; for (const n of ["blockage", "bypass_gap", "weak_fan", "warm_twin"]) out.fix[n] = [null, 10, 30].map(m => { const r = P.simulate(P.CASES[n].cfg, false, m), i = P.stopStep(r); return [Math.max(...P.sevenEighths(r)) / 3600, P.opening(r), i, Math.max(...r.mean.slice(i * 8, i * 8 + 8))]; });
out.predict = P.predict(0.2, 7.5, -0.4);
console.log(JSON.stringify(out));
"""
WORDS = {"alarm, and": "hit", "alarm, but": "false", "no zone alarm": "batch", "MISSED": "missed", "no alarm": "ok"}


@pytest.fixture(scope="module")
def web():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is not installed")
    done = subprocess.run([node, "-e", SCRIPT, str(MODEL), json.dumps(CUSTOM)], capture_output=True, text=True, check=True)
    return json.loads(done.stdout)


def same(js, r):
    d, close = r["diag"], lambda a, b: np.allclose(np.array(a, dtype=float), b, rtol=1e-9, atol=1e-9, equal_nan=True)
    assert (js["status"], js["labels"], js["low"], js["slow"]) == (d["status"], d["labels"], d["batch_low"], r["truly_slow"])
    assert (js["uciOnly"], js["tempOnly"], js["speedOnly"]) == (d["uci_only"], d["temp_only"], d["vel_only"])
    assert close(js["v"], d["v"]) and close(js["dT"], d["dT"]) and close(js["rU"], d["r_uci"])
    assert close(js["hours"], np.where(np.isfinite(r["t78_h"]), r["t78_h"], -1))
    assert js["dp"] == pytest.approx(r["res"].air.dp) and js["contact"] == pytest.approx(r["res"].air.m_contact.sum())
    assert js["latent"] == pytest.approx(r["res"].q_latent.sum(), abs=1e-6)
    assert js["verdicts"] == [next(w for k, w in WORDS.items() if v.startswith(k)) for v in r["verdicts"]]


@pytest.mark.parametrize("name", list(SCENARIOS))
@pytest.mark.parametrize("seed", [0, 7])
@pytest.mark.parametrize("fruit", [False, True])
def test_every_case_matches_python(web, name, seed, fruit):
    same(web[f"{name}{seed}{str(fruit).lower()}"], run(name, seed=seed, use_pulp=fruit))


@pytest.mark.parametrize("i", range(len(CUSTOM)))
def test_changed_inputs_match_python(web, i):
    c, s = CUSTOM[i]
    names = dict(tSupply="t_supply", mass="mass_per_zone", flow="design_flow_per_zone", fanHealth="fan_health", duration="duration", resistance="resistance_mult",
                 gap="gap_area", bypass="pkg_bypass", tInit="t_init", transpiration="transpiration")
    senses = dict(mix="cross_mix", jet="jet_capture", sigmaT="sigma_t", sigmaV="sigma_v", biasSigma="v_bias_sigma", seed="seed", failed="failed_zones")
    cfg, sens = replace(Config(), **{names[k]: v for k, v in c.items()}), SensorConfig(**{senses[k]: tuple(v) if k == "failed" else v for k, v in s.items()})
    same(web[f"custom{i}"], evaluate(cfg, sens, use_pulp=True, pulp_sigma=2))


def test_random_numbers_are_numpys(web):
    for seed, js in zip([0, 1, 20777, 109999], web["normals"]):
        assert np.allclose(js, np.random.default_rng(seed).standard_normal(20000), rtol=1e-9, atol=1e-10)


def test_published_cooling_check_matches_python(web):
    hours, cells = benchmark.predict(0.2, 7.5, -0.4)
    for row, h, c in zip(web["predict"], hours[::60], cells[::60]):
        assert [row["h"], row["inlet"], row["outlet"], row["mean"]] == pytest.approx([h, c[0], c[-1], c.mean()])


@pytest.mark.parametrize("name", list(SCENARIOS))
def test_right_partly_wrong_matches_the_study(web, name):
    assert web["grade"][name] == [verdict(name)[1], verdict(name, use_pulp=True)[1]]


@pytest.mark.parametrize("name", ["blockage", "bypass_gap", "weak_fan", "warm_twin"])
def test_early_fix_and_single_reading_match_python(web, name):
    for js, minute in zip(web["fix"][name], (None, 10, 30)):
        r = run_with_fix(replace(Config(), **SCENARIOS[name]["cfg"]), minute)
        i = stop_index(r)
        assert js == pytest.approx([slowest_zone_hours(r), opening_return(r), i, r["zone_mean"][i].max()], rel=1e-9)
