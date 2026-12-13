"""Segment-level permutation null for the buffered leave-one-segment-out CV.

Labels are shuffled *between segments* (class counts preserved), which keeps
temporal structure and drift intact but destroys any true label relation.
Usage: python scripts/run_permutation.py --sets spectral alpha --n-perm 200
"""
import argparse, json, pathlib, sys
import numpy as np
from sklearn.metrics import balanced_accuracy_score
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))
from eeg_eyestate import data as D, spectral as S, models as M

ap = argparse.ArgumentParser()
ap.add_argument("--data", default="data/eeg-headset-01.csv"); ap.add_argument("--out", default="results")
ap.add_argument("--sets", nargs="+", default=["raw", "spectral", "alpha"])
ap.add_argument("--models", nargs="+", default=["LogReg", "kNN(k=5)"])
ap.add_argument("--n-perm", type=int, default=100)
a = ap.parse_args()

df = D.load(a.data); X, y, _ = D.clean(df); seg = D.segment_ids(y); Xn = X.to_numpy()
WIN, STEP = 128, 64
starts, F = S.log_bandpower(Xn, WIN, STEP)
wseg = S.window_labels(starts, WIN, seg); keep = wseg >= 0
Fk, wseg = F[keep], wseg[keep]; wy = y[starts[keep]]; wpos = starts[keep]
sets = {"raw": (Xn, seg, np.arange(len(y)), 1),
        "spectral": (Fk.reshape(len(Fk), -1), wseg, wpos, WIN),
        "alpha": (Fk[:, :, 2], wseg, wpos, WIN)}
seg_label = D.segment_table(y).set_index("seg").label
zoo = M.make_models(); rng = np.random.default_rng(0)
path = pathlib.Path(a.out) / "permutation.json"
res = json.loads(path.read_text()) if path.exists() else {}
for s in a.sets:
    Xs, gs, ps, sp = sets[s]; ids = np.unique(gs); base = seg_label.loc[ids].to_numpy()
    for name in a.models:
        def run(lbl):
            yy = pd_map = None
            m = dict(zip(ids, lbl)); yy = np.array([m[g] for g in gs])
            return M.evaluate(zoo[name], Xs, yy, gs, "leave_segment_out_buffered", ps, sp)["bal_acc"]
        obs = run(base)
        null = np.array([run(rng.permutation(base)) for _ in range(a.n_perm)])
        p2 = (1 + np.sum(np.abs(null - .5) >= abs(obs - .5))) / (a.n_perm + 1)
        res.setdefault(s, {})[name] = {"obs_bal_acc": obs, "null_mean": float(null.mean()),
            "null_q025": float(np.quantile(null, .025)), "null_q975": float(np.quantile(null, .975)),
            "p_two_sided": float(p2), "p_upper": float((1 + np.sum(null >= obs)) / (a.n_perm + 1)), "n_perm": a.n_perm}
        print(s, name, {k: round(v, 3) for k, v in res[s][name].items()}, flush=True)
        path.write_text(json.dumps(res, indent=2))
