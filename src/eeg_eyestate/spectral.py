"""Windowed spectral features (log10 band power) for EEG channels."""
from __future__ import annotations

import numpy as np
from numpy.lib.stride_tricks import sliding_window_view
from scipy.signal import welch

from .data import FS

BANDS = {"delta": (1, 4), "theta": (4, 8), "alpha": (8, 13),
         "beta": (13, 30), "gamma": (30, 45)}


def log_bandpower(X: np.ndarray, win: int, step: int, fs: float = FS):
    """Return (starts, features) with features shape (n_win, n_ch, n_band)."""
    n = X.shape[0]
    W = sliding_window_view(X, win, axis=0)[::step]        # (nw, ch, win)
    starts = np.arange(0, n - win + 1, step)
    f, P = welch(W, fs=fs, nperseg=win, detrend="linear", axis=-1)
    out = np.empty(P.shape[:2] + (len(BANDS),))
    for k, (lo, hi) in enumerate(BANDS.values()):
        m = (f >= lo) & (f < hi)
        out[..., k] = np.log10(P[..., m].sum(-1) * (f[1] - f[0]) + 1e-12)
    return starts, out


def window_labels(starts: np.ndarray, win: int, seg: np.ndarray):
    """Segment id per window; -1 if the window straddles a label change."""
    s0, s1 = seg[starts], seg[starts + win - 1]
    return np.where(s0 == s1, s0, -1)
