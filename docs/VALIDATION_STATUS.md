# What works, what fails and what is still open

Last updated 31 December 2026. Every number marked *model* comes from our simulation. We have not measured anything ourselves.

## Where the evidence stands
| Question | Status |
|---|---|
| Does the code agree with itself? | Yes. 185 automatic tests pass. 73 of them check the live web page against the Python model. |
| Are heat and air conserved? | Yes. Balance checks and one exact solution. |
| Does it match an independent experiment? | Partly. Fruit cooling only, one fruit, one laboratory. |
| Does the sensor rail find real faults? | Not known. It needs a test rig and then a packhouse. |

## What works (model)
1. Blocked vents. With nine times the flow resistance in zone 5, that zone gets 0.33 of the normal air speed and its air picks up 1.24 times the heat, so useful cooling is 0.41 of normal. Its fruit needs 4.1 hours instead of 1.9 to finish 7/8 of its cooling. A temperature check alone misses it, because the air comes out warmer.
2. Air that slips past the fruit inside the cartons. In zone 3 the air speed is normal and the heat picked up is 0.59 of normal. The fruit needs 3.1 hours.
3. Early repair. If the blocked zone is cleared 10 minutes after the fan starts, it finishes 5 minutes late instead of 132.

## What one return-air reading shows (model)
| Situation | Change in the tunnel's return reading, minutes 1 to 5 | Warmest zone when the batch is stopped |
|---|---|---|
| Healthy load | 0.0 °C | 4.6 °C |
| Zone 5 vents blocked | +0.1 °C | 11.0 °C |
| Air slips past fruit in zone 3 | -1.0 °C | 8.1 °C |
| Large tarp gap | -9.3 °C | 4.4 °C |

The batch is stopped when the return air has covered 7/8 of the way from its first reading to the supply temperature. That is how we read section 2.2.2 of the Packhouse Design Guidelines (BEE, UNEP and AEEE, September 2026). The guideline's advice to restack when return and supply air meet quickly does catch a large tarp gap.

## The same problem, measured in a working grape tunnel
Oliveira et al. (2021, doi:10.1590/fst.14220) followed five pallets of table grapes through a commercial packhouse in Brazil. The crew decided when to stop the tunnel by testing a few grapes from the top boxes, and that fruit was at about 0 °C. Sensors inside the same pallets read about 3 °C. This is not a test of our design. It shows that a load can look finished while part of it is still warm.

## What fools it (model)
1. A tarp gap lowers the pressure for the whole load, so all eight zones cool 24% slower. Speed times heat is the same in every zone and cannot show where the gap is. Read separately, the two signals point to zone 1.
2. A small tarp gap sets off the alarm although cooling is only 2% slower. We mark this one partly right: the gap is real and the zone is correct, but the operator did not need to stop.
3. Warmer fruit can hide a badly cooled zone, and a pallet that arrives cooler can look faulty. One fruit temperature per zone at loading fixes both: the hidden zone is found in 99% of runs and the false alarm falls to 1% (200 runs each, 2 °C reading error). At 3 °C error about 15% of healthy batches raise a false alarm.
4. If air mixes between zones, the neighbour is flagged too.
5. A weak fan, or a sensor outside the jet, gives BATCH LOW without a zone number. This needs a stored healthy batch from the same tunnel at a similar start temperature.
6. A speed sensor that reads 40% low gives a false alarm.

## The first hardware risk
Alimardani and Hoff (2005) report an accuracy of 0.11 to 0.24 m/s for this type of air-speed sensor, calibrated at 20 to 45 °C. Air moves through pallets at 0.14 to 0.27 m/s in four commercial citrus pre-coolers (Sadie et al. 2026). In our model, a fixed offset of 0.02 m/s per sensor causes no false alarms on healthy batches. At 0.05 m/s it is 32% of batches, at 0.11 m/s 90% and at 0.24 m/s 99%. So the bench test has to show that the sensors agree within about 0.02 m/s.

If they do not, we have a fallback. One speed sensor visits all eight zones in turn, and the eight temperature sensors stay where they are. Whatever error that one sensor has is then the same for every zone.

| Offset of each sensor | False alarms, eight sensors | False alarms, one moved sensor | Blocked zone named alone, one moved sensor |
|---|---|---|---|
| 0.02 m/s | 0% | 0% | 100% |
| 0.05 m/s | 32% | 1% | 100% |
| 0.11 m/s | 90% | 3% | 98% |
| 0.24 m/s | 99% | 12% | 88% |

These are 200 simulated runs per row (`sample_outputs/one_sensor_study.csv`). At 0.24 m/s it misses our own pass marks (90% right zone, 10% false alarms). The other costs are a moving part and no backup if that sensor dies.

## The 13 test situations
Right means the light shows the true place or cause of a fault that matters, or PASS when nothing is wrong. Partly right means a true warning that is not exact: a neighbour is named too, no zone is named, or cooling is hardly affected. Wrong means a missed fault or a false alarm.

| | Right | Partly right | Wrong |
|---|---|---|---|
| Air readings only | 7 | 3 | 3 |
| With one fruit temperature per zone | 9 | 3 | 1 |

`sample_outputs/test_situations.csv` lists every situation, what the light shows and how we marked it. An earlier version of this count put the small tarp gap under right.

## Load size and air speed
The model holds 100 kg in each zone. We use its results for a 6-tonne load with 750 kg in each zone. The cooling times are identical if the face area and the air grow in step with the fruit, and a test checks this.

The default load runs with fast air, 0.40 m/s. Commercial pre-coolers are often slower, and everything takes longer. The pattern stays the same (`sample_outputs/slower_air_study.csv`).

| Air speed in a healthy zone | Healthy zone | Blocked zone | Late if never fixed | Late if fixed at minute 10 |
|---|---|---|---|---|
| 0.40 m/s | 1.9 h | 4.1 h | 132 min | 5 min |
| 0.20 m/s | 3.1 h | 7.1 h | 242 min | 6 min |
| 0.14 m/s | 4.0 h | 9.6 h | 333 min | 6 min |

The minutes the fan is stopped for the repair are not included.

## Comparison with published lab data
Sadie et al. (2025), Zenodo doi:10.5281/zenodo.15726691, CC BY 4.0: Valencia oranges in a 1.2 m deep cooling tunnel, two fruit probes, 26 hours. We entered the air speed, bed depth, start temperature and final air temperature from the experiment, took fruit size, density and heat properties from published values, and tuned nothing to fit.

| Air speed | Half-cooling time, two probes | Model average | Model against the probe average |
|---|---|---|---|
| 0.05 m/s | 3.30 h and 5.15 h | 5.87 h | +39% |
| 0.20 m/s | 1.34 h and 1.93 h | 1.70 h | +4% |
| 0.35 m/s | 1.06 h and 1.44 h | 1.08 h | -14% |

* Both probes fall between the model's front and back fruit at all three speeds. That range is wide, so this is a weak test.
* The model overstates the effect of air speed: 5.4 times between 0.05 and 0.35 m/s, against 3.4 times in the lab.
* For our blocked zone (0.14 m/s instead of 0.41) the lab data implies cooling 1.8 to 2.0 times slower. Our model says 2.15 times. The 132 minutes may therefore be somewhat high.
* The paper does not report bulk density, fruit diameter or probe positions, so we assumed them. Moving bulk density by 15% moves the errors by about 10 to 18 points (`sample_outputs/benchmark_sensitivity.csv`).
* This supports the fruit-cooling part of the model. It says nothing about the airflow model, the sensors or the detection rules.

## Not in the model
Respiration heat, the heat stored in cartons and pallets, room gains, temperature differences inside one fruit, three-dimensional airflow, fan start-up, and how sensors behave in cold wet air. Evaporation is included only as a rough option.

No refrigeration engineer has reviewed the physics yet.
