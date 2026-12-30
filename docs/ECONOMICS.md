# Costs and savings

Everything here is worked out from stated assumptions in `precool_pulse/economics.py`. Nothing was metered. The grid factor (0.675 kg CO2 per kWh) is from the CEA CO2 Baseline Database, version 22.0.

## Power for one 6-tonne batch
| Part | kWh |
|---|---|
| Heat to take out of the fruit (6,000 kg, 25 °C, 3.7 kJ per kg per °C) | 154.2 of heat |
| Fan, 4 kW for 4 hours | 16.0 |
| Compressor at COP 2.5, for the fruit heat, 20% other gains and the fan's own heat | 80.4 |
| **Total power** | **96.4** |

Across our ranges the total is 74 to 113 kWh (10th to 90th percentile).

## Power saved in a year
The heat in the fruit has to come out whatever the batch length. Only fan time, and the heat the fan adds, can be saved.

| | Low | Base case | High |
|---|---|---|---|
| kWh | 86 | 152 | 366 |
| Rupees | 671 | 1,220 | 2,923 |
| Tonnes of CO2 | 0.06 | 0.10 | 0.25 |

The base case uses 360 batches a year: 3 a day for 120 days, as in the sample grape packhouse of the World Bank and BEE study (Tables 17 and 18). Low and high are the 10th and 90th percentiles of 20,000 random draws. The base case also assumes that 55% of the blocked zones are found and fixed, and that each fix saves 55 minutes. The saving is about 0.4% of the pre-cooler's power. If batches run on a fixed timer, it is zero and the gain is colder fruit. On power alone a ₹50,000 kit would take decades to pay back.

## A bigger saving: slow the fan once the air is even
A fan at 80% speed moves 80% of the air but needs only about half the power (0.8 cubed). It is safe to slow down only if no zone is already short of air, and that is what the light checks.

In our simulation the fan drops to 80% at minute 10, after the light shows PASS. The batch takes 17 minutes longer (15%), and the fan uses 63% of the energy.

| | Value |
|---|---|
| Power saved per batch | 8.3 kWh, 9% of the batch |
| Power saved in 360 batches | 2,992 kWh, ₹23,934 |
| CO2 avoided | 2.0 t |
| Drive: Easy Altivar 610, 5.5 kW | ₹46,731 before tax, ₹55,143 with GST (eshop.se.com, 31 December 2026) |
| Payback on power alone | 2.3 years |

This needs the optional drive. The fan energy is for a 4-hour batch. With slow air, where our simulated batch also takes about 4 hours, the fan share comes out the same (63%). The figure leaves out fitting cost and drive losses, and nobody has measured it on a grape pre-cooler. A blast-freezer trial for the California Energy Commission saved 39% of fan and compressor energy together by slowing fans in steps.

## Fruit
| Step | Value |
|---|---|
| Fruit cooled in a year, 360 batches of 6 tonnes | 2,160 t |
| Batches with one blocked zone of eight, at 15% | 54 |
| Fruit in those zones | 40.5 t |
| Fruit to save to repay a ₹50,000 kit at ₹40 a kg | 1.25 t, about 3% of it, or 6% if only half of the blocked zones get fixed |

The kit pays back in a year if the share of batches with a blocked zone, times the share of that zone's fruit that is lost, reaches 0.46%. That could be 15% of batches losing 3%, or 5% of batches losing 9%.

The 15% and the ₹40 are our assumptions. The price is in the middle of the range in the food ministry's grape study (TransGraph, 2021): ₹25 to ₹35 a kg at peak arrivals and ₹45 to ₹55 otherwise. The same study puts grape damage at 1.8 to 2%, and 6 to 8% at peak arrivals. Our 1.25 t is 0.06% of the fruit cooled in a season. A pilot has to measure how often zones get blocked, how much fruit is lost because of it, and the price.

## One blocked batch
If the operator waits until the blocked zone is cold, clearing it at minute 10 saves 127 minutes. At 4 kW, plus the power to remove the fan's heat, that is 11.9 kWh, or 12% of a 96.4 kWh batch.

## Cost
Parts for an 8-zone rail: ₹7,204 at retail prices in October 2026, partly our estimate. The fruit reading uses a hand probe, which is not in this price. Calibration bench: ₹10,000 to ₹13,000. Our ceiling for a fitted 16-zone kit is ₹50,000, which is 2% of the ₹25 lakh National Horticulture Board norm for a 6-tonne pre-cooler.

## Correction to our first submission
Our first deck said 60 kWh a batch and 1,350 to 4,050 kWh saved a year. 60 kWh cannot even cover the heat in the fruit, and the savings assumed that all 15 kW stops when a batch ends early. The figures above replace them.
