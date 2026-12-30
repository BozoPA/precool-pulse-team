"""Repeat the detector many times with random sensor errors. MODEL-GENERATED rates, not field accuracy."""
from dataclasses import replace

from .detect import diagnose
from .physics import Config, solve_airflow
from .scenarios import SCENARIOS, _baseline_uci_sum, _simulate_named, run
from .sensing import SensorConfig, observe


def noise_study(runs=200, biases=(0.0, 0.02, 0.05, 0.11, 0.24), sigma_ts=(0.1, 0.5)):
    """v_bias = spread of fixed, unknown speed-sensor offsets (m/s). 0.11 and 0.24 m/s are the accuracy
    figures reported by Alimardani & Hoff (2005), measured at 20-45 C, not in cold air."""
    cases = {"normal": None, "blockage": 4, "package_bypass": 2}
    rows = []
    for sigma_t in sigma_ts:
        for bias in biases:
            row = {"v_bias_sigma_m_s": bias, "sigma_t_K": sigma_t, "runs": runs}
            for name, fault_zone in cases.items():
                res = _simulate_named(name)
                base = SensorConfig(sigma_t=sigma_t, v_bias_sigma=bias, **SCENARIOS[name]["sens"])
                any_flag = hit = exact = 0
                for seed in range(runs):
                    flagged = diagnose(observe(res, replace(base, seed=seed)), baseline_uci_sum=_baseline_uci_sum())["flagged"]
                    any_flag += bool(flagged)
                    hit += fault_zone in flagged
                    exact += flagged == [fault_zone]
                if fault_zone is None:
                    row["normal_false_alarm_rate"] = any_flag / runs
                else:
                    row[f"{name}_zone_flagged_rate"] = hit / runs
                    row[f"{name}_only_that_zone_rate"] = exact / runs
            rows.append(row)
    return rows


def pulp_probe_study(runs=200, sigmas=(0.5, 1.0, 2.0, 3.0)):
    """Detector WITH a pulp temperature per zone. sigma = random error of that pulp reading (K).
    The two confound cases were CONSTRUCTED to defeat the Phase 1 design (its rates are listed for reference),
    so the comparison shows that the pulp reading recovers them, not how often they occur in practice."""
    rows = []
    for sigma in sigmas:
        results = {name: [run(name, seed=seed, use_pulp=True, pulp_sigma=sigma)["diag"]["flagged"] for seed in range(runs)]
                   for name in ("normal", "cool_pallet", "warm_twin")}
        phase1 = {name: [run(name, seed=seed)["diag"]["flagged"] for seed in range(runs)] for name in ("cool_pallet", "warm_twin")}
        rows.append({"pulp_sigma_K": sigma, "runs": runs,
                     "phase1_design_cool_pallet_false_alarm_rate": sum(bool(f) for f in phase1["cool_pallet"]) / runs,
                     "phase1_design_warm_twin_zone_flagged_rate": sum(3 in f for f in phase1["warm_twin"]) / runs,
                     "normal_false_alarm_rate": sum(bool(f) for f in results["normal"]) / runs,
                     "cool_pallet_false_alarm_rate": sum(bool(f) for f in results["cool_pallet"]) / runs,
                     "warm_twin_zone_flagged_rate": sum(3 in f for f in results["warm_twin"]) / runs,
                     "warm_twin_only_that_zone_rate": sum(f == [3] for f in results["warm_twin"]) / runs})
    return rows


def one_sensor_study(runs=200, biases=(0.0, 0.02, 0.05, 0.11, 0.24)):
    """Eight speed sensors with their own unknown offsets, against ONE sensor moved past all eight zones.
    A shared offset cannot make zones look different from each other, so false alarms almost disappear.
    The price is a moving part, about two minutes per reading and nothing left if that sensor dies."""
    rows = []
    for bias in biases:
        row = {"v_bias_sigma_m_s": bias, "runs": runs}
        for design, single in (("eight_sensors", False), ("one_moved_sensor", True)):
            for name, zones, column in (("normal", [], "false_alarm_rate"), ("blockage", [4], "only_the_blocked_zone_rate")):
                sens = SensorConfig(v_bias_sigma=bias, one_speed_sensor=single)
                flags = [diagnose(observe(_simulate_named(name), replace(sens, seed=s)))["flagged"] for s in range(runs)]
                row[f"{design}_{column}"] = sum(bool(f) if name == "normal" else f == zones for f in flags) / runs
        rows.append(row)
    return rows


# What is really wrong in each situation: a zone index, "all" zones, a dead "sensor", or None.
TRUE_CAUSE = {"normal": None, "bypass_gap": 0, "bypass_gap_small": 0, "blockage": 4, "package_bypass": 2, "weak_fan": "all",
              "mixed_return": 0, "jet_missed": 0, "warm_twin": 3, "cool_pallet": None, "sensor_gain_drift": None,
              "sensor_dead": "sensor", "evaporation": None}


def verdict(name, use_pulp=False, seed=0):
    """right  = shows the true place or cause of a fault that matters, or PASS when nothing is wrong
    partly = a true warning that is not exact: a neighbour is named too, no zone is named, or cooling is hardly affected
    wrong  = a missed fault or a false alarm"""
    r = run(name, seed=seed, use_pulp=use_pulp)
    d, cause = r["diag"], TRUE_CAUSE[name]
    shown = "BATCH LOW" if d["status"] == "BATCH LOW" else "PASS" if d["status"] == "PASS" else \
        " ".join(f"zone {z + 1}" for z in d["flagged"]) + (" SENSOR FAULT" if "SENSOR FAULT" in d["labels"] else "")
    if cause is None:
        result = "right" if d["status"] == "PASS" else "wrong"
    elif cause == "sensor":
        result = "right" if "SENSOR FAULT" in d["labels"] and len(d["flagged"]) == 1 else "wrong"
    elif cause == "all":
        result = "right" if d["status"] == "BATCH LOW" else "wrong"
    elif d["flagged"] == [cause]:
        result = "right" if r["truly_slow"] else "partly"
    else:
        result = "partly" if cause in d["flagged"] or d["batch_low"] else "wrong"
    return shown, result


def situation_table():
    """All 13 situations with what the light shows and how we marked it, without and with a fruit reading."""
    rows = []
    for name, spec in SCENARIOS.items():
        slow = [z + 1 for z in run(name)["truly_slow"]]
        shown, result = verdict(name)
        shown_pulp, result_pulp = verdict(name, use_pulp=True)
        rows.append({"situation": name, "description": spec["desc"], "zones_really_slow": "all" if len(slow) == 8 else " ".join(map(str, slow)) or "none",
                     "light_with_air_readings": shown, "marked": result,
                     "light_with_fruit_reading": shown_pulp, "marked_with_fruit_reading": result_pulp})
    return rows


def slower_air_study(flows=(0.1, 0.0675, 0.05, 0.035)):
    """The same blocked zone at slower design air speeds. 0.14 to 0.27 m/s was measured in commercial citrus
    pre-coolers (Sadie et al. 2026); our default load runs at about 0.41 m/s."""
    from .response import run_with_fix, slowest_zone_hours, stop_index
    rows = []
    for flow in flows:
        healthy_cfg = Config(design_flow_per_zone=flow)
        blocked_cfg = replace(healthy_cfg, **SCENARIOS["blockage"]["cfg"])
        healthy, never, fixed = (run_with_fix(healthy_cfg, hours=16), run_with_fix(blocked_cfg, hours=16), run_with_fix(blocked_cfg, 10, hours=16))
        h, b, f = map(slowest_zone_hours, (healthy, never, fixed))
        air = solve_airflow(healthy_cfg)
        rows.append({"healthy_air_speed_m_s": round(float(air.m_through[0] / (1.27 * healthy_cfg.zone_area)), 2),
                     "healthy_h": round(h, 1), "blocked_zone_h": round(b, 1), "times_slower": round(b / h, 2),
                     "minutes_late_never_fixed": round(60 * (b - h)), "minutes_late_fixed_at_10": round(60 * (f - h)),
                     "warmest_zone_at_stop_C": round(float(never["zone_mean"][stop_index(never)].max()), 1)})
    return rows
