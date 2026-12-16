"""Generate the small example datasets in examples/data/.

The demo deck reads these until you put your own files in data/.
Run from the repo root: python3 scripts/make_example_data.py
"""

import csv
import math
import random
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "examples" / "data"
SEED = 42
STEPS = 120
STEP_SIZE = 25_000


def learning_curve(
    step: int, rate: float, ceiling: float, noise: float, rng: random.Random
) -> float:
    """Saturating curve with noise, like a training reward."""
    progress = 1 - math.exp(-rate * step / (STEPS * STEP_SIZE))
    return round(ceiling * progress + rng.gauss(0, noise), 4)


def write_training(rng: random.Random) -> None:
    """Reward of three runs over training steps."""
    path = OUT_DIR / "training.csv"
    with path.open("w", newline="") as file:
        writer = csv.writer(file)
        writer.writerow(["step", "reward", "baseline", "no_prior"])
        for i in range(STEPS + 1):
            step = i * STEP_SIZE
            writer.writerow(
                [
                    step,
                    learning_curve(step, 4.0, 0.92, 0.02, rng),
                    learning_curve(step, 2.2, 0.61, 0.02, rng),
                    learning_curve(step, 1.2, 0.48, 0.03, rng),
                ]
            )


def write_benchmark() -> None:
    """Success rate per method, for a bar chart."""
    rows = [
        ("Random", 0.04, 0.02),
        ("Scripted", 0.38, 0.31),
        ("RL", 0.71, 0.55),
        ("RL + prior", 0.89, 0.78),
    ]
    path = OUT_DIR / "benchmark.csv"
    with path.open("w", newline="") as file:
        writer = csv.writer(file)
        writer.writerow(["method", "train", "test"])
        writer.writerows(rows)


def main() -> None:
    """Write every example file."""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    rng = random.Random(SEED)
    write_training(rng)
    write_benchmark()
    print(f"Wrote example data to {OUT_DIR}")


if __name__ == "__main__":
    main()
