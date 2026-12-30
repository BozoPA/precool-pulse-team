"""Checks on the tunnel-wide temperature reading and on fixing a fault part-way through a batch."""
from dataclasses import replace

import numpy as np
import pytest

from precool_pulse.physics import Config, simulate
from precool_pulse.response import opening_return, run_with_fix, slowest_zone_hours, stop_index, summary
from precool_pulse.scenarios import SCENARIOS


def _cfg(name):
    return replace(Config(), **SCENARIOS[name]["cfg"])


@pytest.mark.parametrize("name", ["normal", "blockage", "bypass_gap"])
def test_without_a_fix_it_matches_the_main_model(name):
    cfg = _cfg(name)
    main, mine = simulate(cfg), run_with_fix(cfg)
    n = len(mine["t_h"])
    assert np.allclose(mine["zone_mean"], main.t_prod_mean[:n], atol=1e-9)


def test_fixing_at_minute_zero_is_a_healthy_batch():
    fixed, healthy = run_with_fix(_cfg("blockage"), 0), run_with_fix(Config())
    assert np.allclose(fixed["zone_mean"], healthy["zone_mean"], atol=1e-9)


def test_one_return_temperature_misses_a_blocked_zone_but_sees_a_gap():
    healthy = opening_return(run_with_fix(Config()))
    assert abs(opening_return(run_with_fix(_cfg("blockage"))) - healthy) < 0.3
    assert opening_return(run_with_fix(_cfg("bypass_gap"))) - healthy < -5


def test_stopping_on_return_air_leaves_the_blocked_zone_warm():
    r = run_with_fix(_cfg("blockage"))
    i = stop_index(r)
    assert r["zone_mean"][i].argmax() == 4
    assert r["zone_mean"][i].max() - r["zone_mean"][i].mean() > 5


def test_an_earlier_fix_is_never_worse():
    cfg = _cfg("blockage")
    times = [slowest_zone_hours(run_with_fix(cfg, m)) for m in (5, 10, 30, 60, None)]
    assert times == sorted(times)


def test_published_numbers_are_reproduced():
    rows = {r["fixed_after_min"]: r for r in summary("blockage")}
    assert rows["never"]["warmest_zone_at_stop_C"] == 11.0
    assert rows["never"]["extra_minutes_vs_healthy"] == 132
    assert rows[10]["extra_minutes_vs_healthy"] == 5


def test_money_and_energy_figures_used_in_the_deck():
    from precool_pulse.economics import batch_energy, blocked_zone_exposure, energy_of_waiting, _case
    e = blocked_zone_exposure()
    assert e["batches_with_a_blocked_zone"] == pytest.approx(54)
    assert e["tonnes_through_a_blocked_zone"] == pytest.approx(40.5)
    assert e["tonnes_to_save_to_repay_kit"] == pytest.approx(1.25)
    assert e["share_of_that_fruit_percent"] == pytest.approx(3.09, abs=0.01)
    assert e["faults_times_loss_needed_percent"] == pytest.approx(0.46, abs=0.005)
    assert energy_of_waiting(127) == pytest.approx(11.9, abs=0.1)
    assert energy_of_waiting(127) / batch_energy(_case("base"))["batch_kwh"] == pytest.approx(0.12, abs=0.005)


def test_the_blocked_zone_slowdown_is_close_to_what_published_data_implies():
    from precool_pulse.benchmark import slowdown_when_air_drops
    lab = slowdown_when_air_drops()
    model = slowest_zone_hours(run_with_fix(_cfg("blockage"))) / slowest_zone_hours(run_with_fix(Config()))
    assert 1.6 < lab["piecewise"] < lab["one_curve"] < model < 2.3


def test_slowing_the_fan_saves_fan_power_and_costs_time():
    from precool_pulse.economics import slower_fan_year
    from precool_pulse.response import slower_fan
    full, slow = slower_fan(1.0), slower_fan(0.8)
    assert full["fan_energy_share"] == pytest.approx(1.0) and full["extra_minutes"] == 0
    assert slow["fan_energy_share"] == pytest.approx(0.63, abs=0.01) and slow["extra_minutes"] == 17
    y = slower_fan_year()
    assert y["kwh_per_batch"] == pytest.approx(8.3, abs=0.05) and y["kwh_per_year"] == pytest.approx(2992, abs=2)
    assert y["t_co2_per_year"] == pytest.approx(2.0, abs=0.05) and y["drive_payback_years"] == pytest.approx(2.3, abs=0.05)


def test_the_slower_fan_follows_the_fan_laws():
    from precool_pulse.physics import solve_airflow
    full = solve_airflow(Config())
    q, n = Config().fan_qmax_factor, 0.8
    correction = (1 - 1 / (q * n) ** 2) / (1 - 1 / q**2)
    slow = solve_airflow(Config(fan_qmax_factor=q * n, fan_health=n**2 * correction))
    assert slow.m_through[0] / full.m_through[0] == pytest.approx(n)
    assert slow.dp / full.dp == pytest.approx(n**2)


def test_a_fan_that_cannot_be_slowed_is_refused():
    from precool_pulse.response import slower_fan
    for speed in (0.0, 1.2, 0.4):
        with pytest.raises(ValueError):
            slower_fan(speed)
    with pytest.raises(ValueError):
        slower_fan(0.8, cfg=_cfg("blockage"))


def test_a_fixed_load_size_does_not_matter_when_area_and_air_scale_with_it():
    big = dict(mass_per_zone=750.0, zone_area=0.25 * 7.5, design_flow_per_zone=0.1 * 7.5)
    small, large = run_with_fix(_cfg("blockage")), run_with_fix(replace(_cfg("blockage"), **big))
    assert np.allclose(small["zone_mean"], large["zone_mean"], atol=1e-6)


def test_the_pattern_holds_at_slower_air_speeds():
    from precool_pulse.study import slower_air_study
    rows = slower_air_study(flows=(0.1, 0.035))
    assert rows[1]["healthy_h"] == 4.0 and rows[1]["blocked_zone_h"] == 9.6
    assert all(2.1 < r["times_slower"] < 2.5 and r["minutes_late_fixed_at_10"] <= 6 for r in rows)
