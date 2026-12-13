"""Leakage-aware model evaluation.

Compares a *leaky* random k-fold against two time-aware schemes
(contiguous k-fold, leave-one-segment-out) on three feature sets.
Usage: python scripts/run_models.py --sets raw spectral alpha
Results are merged into results/models.json.
"""
import argparse, json, pathlib, sys, time
import numpy as np, pandas as pd
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))
from eeg_eyestate import data as D, spectral as S, models as M

ap = argparse.ArgumentParser()
ap.add_argument("--data", default="data/eeg-headset-01.csv")
ap.add_argument("--out", default="results")
ap.add_argument("--sets", nargs="+", default=["raw", "spectral", "alpha"])
ap.add_argument("--schemes", nargs="+", default=["random_kfold", "contiguous_kfold", "leave_segment_out", "leave_segment_out_buffered"])
ap.add_argument("--models", nargs="+", default=list(M.make_models()))
ap.add_argument("--trees", type=int, default=100)
a = ap.parse_args()

df = D.load(a.data); X, y, _ = D.clean(df); seg = D.segment_ids(y)
Xn = X.to_numpy()
WIN, STEP = 128, 64
starts, F = S.log_bandpower(Xn, WIN, STEP)
wseg = S.window_labels(starts, WIN, seg); keep = wseg >= 0
Fk, wseg = F[keep], wseg[keep]; wy = y[starts[keep]]
wpos = starts[keep]
sets = {"raw": (Xn, y, seg, np.arange(len(y)), 1),
        "spectral": (Fk.reshape(len(Fk), -1), wy, wseg, wpos, WIN),
        "alpha": (Fk[:, :, list(S.BANDS).index("alpha")], wy, wseg, wpos, WIN)}

path = pathlib.Path(a.out) / "models.json"
res = json.loads(path.read_text()) if path.exists() else {}
zoo = M.make_models(a.trees)
for s in a.sets:
    Xs, ys, gs, ps, sp = sets[s]
    res.setdefault(s, {})["n"] = int(len(ys))
    res[s]["majority_acc"] = float(max(ys.mean(), 1 - ys.mean()))
    for scheme in a.schemes:
        for name in a.models:
            t0 = time.time()
            res[s].setdefault(scheme, {})[name] = M.evaluate(zoo[name], Xs, ys, gs, scheme, ps, sp)
            r = res[s][scheme][name]
            print(f"{s:9s} {scheme:18s} {name:11s} acc={r['acc']:.3f} bal={r['bal_acc']:.3f} auc={r['auc']:.3f} ({time.time()-t0:.0f}s)", flush=True)
    path.write_text(json.dumps(res, indent=2))
