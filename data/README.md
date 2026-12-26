# data/

Put your own data here: CSV or JSON files that your charts and simulations read.
Everything in this folder except this README is ignored by git, so results,
exports and large files stay on your machine.

- Refer to a file from a slide by its path from the repo root, for example
  `<o-chart src="data/training.csv" x="step" y="reward"></o-chart>`.
- If `data/<name>` does not exist, Orrery falls back to `examples/data/<name>`.
  That is how the demo deck works on a fresh clone. `orrery check` tells you
  when a slide still uses example data.
- Scripts that fetch or clean data belong in `scripts/` and write here.
  See `scripts/wandb_export.py` for an example.

## Formats

**CSV**: a header row, then one row per point. Numbers are parsed, empty
cells are skipped.

```csv
step,reward,baseline
0,0.12,0.10
1000,0.35,0.18
```

**JSON**: either a list of rows, or an object of columns.

```json
[
  { "step": 0, "reward": 0.12 },
  { "step": 1000, "reward": 0.35 }
]
```

```json
{ "step": [0, 1000], "reward": [0.12, 0.35] }
```
