"""Two questions the scenarios do not answer.

1. Would one return-air temperature for the whole tunnel notice the fault?
   India's packhouse design guidelines (BEE, UNEP, AEEE, September 2026, section 2.2.2) tell operators to
   watch return and supply air: if they quickly become equal, air has short-cycled and the stacking must be
   corrected. They also say pre-cooling is commonly stopped when return air is "within 7/8th" of supply.
   We read that as: return air has covered 7/8 of the way from its first reading to the supply temperature.
2. If the operator fixes the fault a few minutes after the fan starts, what changes?

All values are MODEL-GENERATED. No packhouse was measured.
"""
from __future__ import annotations

from dataclasses import replace

import numpy as np

from .physics import CP_AIR, Config, cell_effectiveness, per_zone, solve_airflow
from .scenarios import SCENARIOS, fault_free

OPENING = (60.0, 300.0)   # s, the same window the detector uses


def _steps(cfg):
    air = solve_airflow(cfg)
    return air, air.m_contact * CP_AIR, cell_effectiveness(cfg, air.m_contact)


def run_with_fix(cfg: Config, fix_minutes: float | None = None, hours: float = 8.0) -> dict:
    """Cool the load with its fault, remove the fault at fix_minutes (None = never), and carry on from there."""
    faulty, healthy = _steps(cfg), _steps(fault_free(cfg))
    n, cells = cfg.n_zones, cfg.n_cells
    t_init = per_zone(cfg.t_init, n, "t_init")
    temp = np.repeat(t_init[:, None], cells, axis=1)
    cap = cfg.mass_per_zone / cells * cfg.cp_prod
    steps = int(round(hours * 3600 / cfg.dt))
    fix_at = np.inf if fix_minutes is None else fix_minutes * 60.0
    t = np.arange(steps) * cfg.dt
    zone_mean, tunnel_return = np.empty((steps, n)), np.empty(steps)
    for s in range(steps):
        air, cap_rate, eff = faulty if t[s] < fix_at else healthy
        zone_mean[s] = temp.mean(axis=1)
        t_air = np.full(n, cfg.t_supply)
        for k in range(cells):
            rise = eff * (temp[:, k] - t_air)
            temp[:, k] -= cap_rate * rise * cfg.dt / cap
            t_air = t_air + rise
        # everything that reaches the fan, mixed: air off the fruit plus air that skipped it
        tunnel_return[s] = (air.m_contact @ t_air + (air.m_gap + air.m_pkg_bypass).sum() * cfg.t_supply) / air.m_zone.sum()
    return {"t_h": t / 3600, "zone_mean": zone_mean, "tunnel_return": tunnel_return, "cfg": cfg}


def opening_return(run) -> float:
    use = (run["t_h"] * 3600 >= OPENING[0]) & (run["t_h"] * 3600 <= OPENING[1])
    return float(run["tunnel_return"][use].mean())


def stop_index(run) -> int:
    """First step where the tunnel's return air has covered 7/8 of the way to supply (our reading of the rule)."""
    t_supply = run["cfg"].t_supply
    target = t_supply + (run["tunnel_return"][0] - t_supply) / 8
    return int(np.nonzero(run["tunnel_return"] <= target)[0][0])


def slowest_zone_hours(run) -> float:
    t_supply = run["cfg"].t_supply
    target = t_supply + (run["zone_mean"][0] - t_supply) / 8
    done = run["zone_mean"] <= target
    return float(max(run["t_h"][np.nonzero(done[:, z])[0][0]] if done[:, z].any() else np.inf for z in range(done.shape[1])))


def slower_fan(speed: float = 0.8, after_minutes: float = 10.0, cfg: Config = Config(), hours: float = 16.0) -> dict:
    """An even load whose fan is slowed to `speed` (1 = full) once the light has shown PASS.

    Fan laws: air flow follows speed, pressure its square and power its cube. Drive losses are not included.
    Returns the fan energy as a share of a full-speed batch and how much longer the load takes to reach 7/8."""
    if not 0 < speed <= 1:
        raise ValueError("speed must be above 0 and at most 1")
    if np.ptp(solve_airflow(cfg).m_contact) > 1e-9:
        raise ValueError("this check is for a load whose air is even")
    q = cfg.fan_qmax_factor                      # free delivery against the design flow
    if q * speed <= 1:
        raise ValueError("speed is too low for this fan curve")
    # solve_airflow works out the maximum pressure from the free delivery, so correct for that to get exactly speed**2
    correction = (1 - 1 / (q * speed) ** 2) / (1 - 1 / q**2)
    full_rate = _steps(cfg)
    slow_rate = _steps(replace(cfg, fan_qmax_factor=q * speed, fan_health=cfg.fan_health * speed**2 * correction))

    def finish(second_rate, power):
        temp = np.full((cfg.n_zones, cfg.n_cells), per_zone(cfg.t_init, cfg.n_zones, "t_init")[:, None], dtype=float)
        target = cfg.t_supply + (temp.mean() - cfg.t_supply) / 8
        cap = cfg.mass_per_zone / cfg.n_cells * cfg.cp_prod
        energy = 0.0
        for step in range(int(hours * 3600 / cfg.dt)):
            if temp.mean(axis=1).max() <= target:
                return step * cfg.dt / 3600, energy / 3600
            late = step * cfg.dt >= after_minutes * 60
            _, cap_rate, eff = second_rate if late else full_rate
            t_air = np.full(cfg.n_zones, cfg.t_supply)
            for k in range(cfg.n_cells):
                rise = eff * (temp[:, k] - t_air)
                temp[:, k] -= cap_rate * rise * cfg.dt / cap
                t_air = t_air + rise
            energy += (power if late else 1.0) * cfg.dt
        raise ValueError("the load did not finish; give more hours")

    h_full, e_full = finish(full_rate, 1.0)
    h_slow, e_slow = finish(slow_rate, speed**3)
    return {"fan_speed": speed, "slowed_after_min": after_minutes, "full_speed_h": round(h_full, 2), "slowed_h": round(h_slow, 2),
            "extra_minutes": round(60 * (h_slow - h_full)), "times_longer": round(h_slow / h_full, 3),
            "fan_energy_share": round(e_slow / e_full, 3), "data_kind": "MODEL-GENERATED"}


def summary(name: str = "blockage", fixes=(None, 60, 30, 10)) -> list[dict]:
    base = Config()
    healthy = run_with_fix(base)
    cfg = replace(base, **SCENARIOS[name]["cfg"])
    rows = []
    for fix in fixes:
        r = run_with_fix(cfg, fix)
        i = stop_index(r)
        rows.append({
            "scenario": name, "fixed_after_min": "never" if fix is None else fix,
            "tunnel_return_opening_C": round(opening_return(r), 1),
            "change_vs_healthy_C": round(opening_return(r) - opening_return(healthy), 1),
            "stopped_at_h": round(float(r["t_h"][i]), 2),
            "load_average_at_stop_C": round(float(r["zone_mean"][i].mean()), 1),
            "warmest_zone_at_stop_C": round(float(r["zone_mean"][i].max()), 1),
            "slowest_zone_7_8_h": round(slowest_zone_hours(r), 2),
            "extra_minutes_vs_healthy": round(60 * (slowest_zone_hours(r) - slowest_zone_hours(healthy))),
            "data_kind": "MODEL-GENERATED"})
    return rows


if __name__ == "__main__":
    import csv
    import sys

    rows = [r for name in ("normal", "blockage", "package_bypass", "bypass_gap", "bypass_gap_small") for r in summary(name)]
    writer = csv.DictWriter(sys.stdout, fieldnames=list(rows[0]))
    writer.writeheader()
    writer.writerows(rows)
