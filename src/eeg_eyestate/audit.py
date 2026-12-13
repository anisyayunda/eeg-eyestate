"""EEG label-leakage audit: a small, shareable command-line tool.

    python -m eeg_eyestate.audit data/eeg-headset-01.csv --label eye_state

Reports (i) corrupt samples, (ii) label-run structure, (iii) temporal
autocorrelation / approximate effective sample size and (iv) the gap between
a leaky random k-fold and a leakage-aware buffered leave-segment-out
estimate for a kNN baseline. A large gap means headline accuracy should not
be trusted.
"""
from __future__ import annotations

import argparse, json
import numpy as np
import pandas as pd

from .data import FS, find_corrupt_rows, segment_ids
from .models import make_models, evaluate


def audit(path: str, label: str = "eye_state", fs: float = FS) -> dict:
    df = pd.read_csv(path)
    y = df[label].to_numpy()
    X = df.drop(columns=label).select_dtypes("number").astype(float)
    bad = find_corrupt_rows(X)
    Xc = X.copy(); Xc.iloc[bad] = np.nan; Xc = Xc.interpolate(limit_direction="both")
    seg = segment_ids(y)
    n_seg = int(seg.max() + 1)
    rho = float(np.median([Xc[c].autocorr(1) for c in Xc]))
    n_eff = float(len(Xc) * (1 - rho) / (1 + rho)) if rho < 1 else float("nan")
    knn = make_models()["kNN(k=5)"]; Xn = Xc.to_numpy(); pos = np.arange(len(y))
    leaky = evaluate(knn, Xn, y, seg, "random_kfold")["bal_acc"]
    honest = evaluate(knn, Xn, y, seg, "leave_segment_out_buffered", pos, 1)["bal_acc"]
    return {"n_samples": len(df), "duration_s": len(df) / fs, "n_corrupt_rows": int(len(bad)),
            "corrupt_rows": bad.tolist(), "n_label_segments": n_seg,
            "samples_per_segment": float(len(y) / n_seg), "lag1_autocorr": rho,
            "approx_effective_n": n_eff, "knn_bal_acc_random_kfold": leaky,
            "knn_bal_acc_buffered_LOSO": honest, "leakage_gap": leaky - honest,
            "verdict": ("LEAKAGE-PRONE: random-split accuracy is inflated by temporal autocorrelation"
                        if leaky - honest > 0.15 else "no large random-vs-blocked gap detected")}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("csv"); ap.add_argument("--label", default="eye_state"); ap.add_argument("--fs", type=float, default=FS)
    a = ap.parse_args()
    print(json.dumps(audit(a.csv, a.label, a.fs), indent=2))


if __name__ == "__main__":
    main()
