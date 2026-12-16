"""Export Weights & Biases run histories to a CSV in data/ for <o-chart>.

Example:
    pip install wandb
    python3 scripts/wandb_export.py team/project abc123 def456 --metric train/reward
    (add --names "Ours,Baseline" --out data/reward.csv to choose names and file)

The CSV has one `step` column and one column per run, named after --names.
data/ is gitignored, so the export stays on your machine.
"""

import argparse
import csv
from pathlib import Path


def fetch_history(project: str, run_id: str, metric: str) -> dict[int, float]:
    """Return {step: value} for one metric of one run."""
    import wandb  # Imported here so the script's --help works without wandb.

    run = wandb.Api().run(f"{project}/{run_id}")
    history = run.scan_history(keys=["_step", metric])
    return {row["_step"]: row[metric] for row in history if row.get(metric) is not None}


def write_csv(path: Path, names: list[str], histories: list[dict[int, float]]) -> None:
    """Merge histories on their steps and write one CSV."""
    steps = sorted({step for history in histories for step in history})
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="") as file:
        writer = csv.writer(file)
        writer.writerow(["step", *names])
        for step in steps:
            writer.writerow([step, *(history.get(step, "") for history in histories)])


def main() -> None:
    """Parse arguments, fetch the runs and write the CSV."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("project", help="entity/project")
    parser.add_argument("runs", nargs="+", help="run ids")
    parser.add_argument("--metric", required=True, help="metric key, e.g. train/reward")
    parser.add_argument("--names", help="comma-separated column names, one per run")
    parser.add_argument("--out", type=Path, default=Path("data/wandb.csv"))
    args = parser.parse_args()

    names = args.names.split(",") if args.names else args.runs
    if len(names) != len(args.runs):
        parser.error("--names needs one name per run")
    histories = [fetch_history(args.project, run, args.metric) for run in args.runs]
    write_csv(args.out, names, histories)
    print(f"Wrote {args.out}")


if __name__ == "__main__":
    main()
