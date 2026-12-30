# PreCool Pulse

PreCool Pulse tells a packhouse operator which part of a fruit load is not getting cold, five minutes after the pre-cooler fan starts.

Prototype for the Yuva Yodha Energy Tech Hackathon 2026, Challenge 01 (Sustainable Agriculture).
Team: Parth Agrawal (team lead), Harshit Jain, Gorima Ghosh, Nilesh Sharma. IMI New Delhi.

> **All results here are simulated.** The sensor rail has not been built, and we have not measured anything in a packhouse.

## Try it
* Live dashboard: https://bozopa.github.io/precool-pulse-team/ (phone or laptop, nothing to install). Pick a problem, see what the light says, then press Clear it at minute 10.
* On your own computer: `streamlit run app.py`. All 13 test situations, every input can be changed, results download as CSV or JSON.

## The idea
A clip-on rail on the side where the air comes out reads air temperature and air speed in eight zones. One more sensor reads the supply air. For each zone we compare two things with the median of the eight: how fast the air moves, and how much heat it picked up. If either one is more than 20% low, the light turns red and shows the zone number.

## What we found
* India's packhouse design guidelines (BEE, UNEP and AEEE, September 2026) tell operators to watch the supply air and one return-air temperature for the whole load. In our simulation a blocked zone moves that reading by 0.1 °C. When the batch is stopped, the fruit in that zone is still at 11.0 °C.
* The eight-zone rail names the blocked zone within five minutes. Cleared at minute 10, that zone finishes 5 minutes late. Left alone, it finishes 132 minutes late.
* It can be fooled. In 13 test situations it is right 7 times, partly right 3 times and wrong 3 times. With one fruit temperature per zone at loading it is right 9 times, partly right 3 times and wrong once. The full list is in `sample_outputs/test_situations.csv`.
* The air-speed sensor is the first thing to prove in hardware. With the accuracy published for this type, eight separate sensors would give false alarms on 90 to 99% of healthy batches. One sensor moved past all eight zones brings that down to 3 to 12% in our simulation, so that is our fallback.
* Fixing blocked zones saves little power, so the kit has to pay back through fruit. Slowing the fan once the light shows PASS saves much more: about 8 kWh a batch in our simulation, with an added drive. See `docs/ECONOMICS.md`.

Full list of what works, what fails and what is still open: `docs/VALIDATION_STATUS.md`.

## What changed since Round 1
* Round 1 multiplied the two readings into one score. A large tarp gap gave the same score in every zone, so the light now checks air speed and heat pickup separately.
* We added one fruit temperature per zone at loading. Without it, warmer fruit can hide a badly cooled zone.
* Our Round 1 power saving (up to 1,350 to 4,050 kWh a year) assumed the whole cooler stops early. That was too high. `docs/ECONOMICS.md` has the figures that replace it.
* The test rig planned for November is not built yet. All results are still simulated.

## Run it
Python 3.11 or newer. Tested with Python 3.13 on Linux.
```
python -m venv .venv
.venv/bin/pip install -r requirements.txt          # Windows: .venv\Scripts\pip install -r requirements.txt
.venv/bin/python -m pytest tests -q                 # about one minute
.venv/bin/python -m precool_pulse list
.venv/bin/python -m precool_pulse run blockage --seed 1 --out outputs
.venv/bin/python -m precool_pulse all --out outputs
.venv/bin/python -m precool_pulse.response          # one return-air reading, and what an early fix changes
.venv/bin/streamlit run app.py                      # dashboard at http://localhost:8501
```
After installation it runs offline, with no account or API key.

## What is where
| Path | Contents |
|---|---|
| `precool_pulse/` | the model: `physics.py`, `sensing.py`, `detect.py`, `scenarios.py`, `response.py`, `study.py`, `economics.py`, `benchmark.py`, `cli.py` |
| `web/` | the live page: the same `app.py`, packed to run in a browser |
| `web/` | live dashboard: the same model in JavaScript. `python web/build.py` packs it into `web/index.html`, and `tests/test_web_model.py` checks it against the Python model |
| `app.py` | the same dashboard in Streamlit, for your own computer |
| `tests/` | automatic tests |
| `benchmark_data/` | published lab measurements by others (CC BY 4.0) |
| `sample_outputs/` | results of one full run, to compare with yours |
| `docs/` | architecture, what works and what does not, economics, screenshots |

## Licence and credit
Our code is under the MIT licence (`LICENSE`). The lab data is not ours: see `THIRD_PARTY.md`.

The idea and the direction of the project are the team's. AI tools helped with the code, the writing and the slides. The team is responsible for all of it.
