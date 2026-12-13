"""Loading, quality control and segmentation of the EEG eye-state data.

Dataset: 14,980 samples x 14 EEG channels (Emotiv EPOC) + ``eye_state``
(0 = eyes open, 1 = eyes closed). Rows are in temporal order (~117 s,
~128 Hz according to the UCI documentation of the original dataset).
"""
from __future__ import annotations

import numpy as np
import pandas as pd

FS = 128.0  # Hz, assumed from the UCI documentation (14,980 samples / 117 s)
LABEL = "eye_state"
# NOTE: the Kaggle copy names the 6th channel "P"; in the Emotiv EPOC 10-20
# montage this is P7. We keep the file's column name to stay reproducible.
CHANNELS = ["AF3", "F7", "F3", "FC5", "T7", "P", "O1", "O2",
            "P8", "T8", "FC6", "F4", "F8", "AF4"]


def load(path: str) -> pd.DataFrame:
    df = pd.read_csv(path)
    missing = set(CHANNELS + [LABEL]) - set(df.columns)
    if missing:
        raise ValueError(f"Missing columns: {sorted(missing)}")
    return df[CHANNELS + [LABEL]].copy()


def find_corrupt_rows(X: pd.DataFrame, thresh: float = 1000.0) -> np.ndarray:
    """Row indices where any channel deviates from its median by > ``thresh``.

    Normal EPOC values sit around 4000-4700 with a few tens of units of
    spread; corrupt samples reach 10^5-10^6. The result is identical for
    any threshold between 500 and 2000 (see ``scripts/run_analysis.py``).
    """
    dev = (X - X.median()).abs()
    return np.flatnonzero((dev > thresh).any(axis=1).to_numpy())


def clean(df: pd.DataFrame, thresh: float = 1000.0):
    """Blank corrupt rows and linearly interpolate to keep time continuity."""
    X = df[CHANNELS].astype(float).copy()
    bad = find_corrupt_rows(X, thresh)
    X.iloc[bad] = np.nan
    X = X.interpolate(method="linear", limit_direction="both")
    return X, df[LABEL].to_numpy(), bad


def segment_ids(y: np.ndarray) -> np.ndarray:
    """Integer id of each contiguous run of identical labels."""
    return np.concatenate([[0], np.cumsum(np.diff(y) != 0)])


def segment_table(y: np.ndarray) -> pd.DataFrame:
    seg = segment_ids(y)
    t = (pd.DataFrame({"seg": seg, "y": y})
         .groupby("seg").agg(label=("y", "first"), n=("y", "size")))
    t["start"] = t["n"].cumsum() - t["n"]
    t["duration_s"] = t["n"] / FS
    return t.reset_index()
