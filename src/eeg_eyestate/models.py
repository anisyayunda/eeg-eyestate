"""Model zoo and three validation schemes (one leaky, two leakage-aware)."""
from __future__ import annotations

import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, balanced_accuracy_score, roc_auc_score
from sklearn.model_selection import KFold, LeaveOneGroupOut
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

SEED = 0


def make_models(n_trees: int = 100):
    return {
        "LogReg": lambda: make_pipeline(StandardScaler(),
                                        LogisticRegression(max_iter=2000)),
        "kNN(k=5)": lambda: make_pipeline(StandardScaler(),
                                          KNeighborsClassifier(5)),
        "RandForest": lambda: RandomForestClassifier(
            n_estimators=n_trees, random_state=SEED, n_jobs=-1),
    }


BUFFER = 640  # samples (= 5 s at 128 Hz) removed from training around a test segment


def splits(scheme: str, X, y, groups, pos=None, span=1):
    if scheme == "random_kfold":          # LEAKY: neighbours in time cross folds
        return KFold(10, shuffle=True, random_state=SEED).split(X)
    if scheme == "contiguous_kfold":      # blocked in time
        return KFold(10, shuffle=False).split(X)
    if scheme == "leave_segment_out":     # each label run held out entirely
        return LeaveOneGroupOut().split(X, y, groups)
    if scheme == "leave_segment_out_buffered":
        # as above, but also drop training rows within BUFFER samples of the
        # held-out segment, so temporally adjacent (opposite-label) rows
        # cannot act as nearest neighbours.
        def gen():
            idx = np.arange(len(y))
            for g in np.unique(groups):
                te = idx[groups == g]
                lo, hi = pos[te].min() - BUFFER, pos[te].max() + span + BUFFER
                tr = idx[(groups != g) & ((pos + span <= lo) | (pos >= hi))]
                yield tr, te
        return gen()
    raise ValueError(scheme)


def evaluate(make, X, y, groups, scheme: str, pos=None, span=1) -> dict:
    """Pooled out-of-fold metrics."""
    pred = np.zeros_like(y)
    score = np.zeros(len(y), dtype=float)
    for tr, te in splits(scheme, X, y, groups, pos, span):
        m = make().fit(X[tr], y[tr])
        pred[te] = m.predict(X[te])
        score[te] = m.predict_proba(X[te])[:, 1]
    return {"acc": accuracy_score(y, pred),
            "bal_acc": balanced_accuracy_score(y, pred),
            "auc": roc_auc_score(y, score)}
