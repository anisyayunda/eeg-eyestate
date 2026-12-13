"""Figures + LaTeX-ready tables from results/models.json and permutation.json."""
import json, pathlib
import numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
plt.rcParams.update({"font.size": 8, "axes.spines.top": False, "axes.spines.right": False,
                     "legend.fontsize": 7, "figure.dpi": 150})
R = json.loads(pathlib.Path("results/models.json").read_text())
schemes = [("random_kfold", "Random\n10-fold\n(leaky)"), ("contiguous_kfold", "Contiguous\n10-fold"),
           ("leave_segment_out", "Leave-one-\nsegment-out"), ("leave_segment_out_buffered", "LOSO +\n5 s buffer")]
models = ["LogReg", "kNN(k=5)", "RandForest"]; cols = ["#999999", "#2b8cbe", "#d95f0e"]
fig, ax = plt.subplots(1, 2, figsize=(7.0, 2.7), sharey=True)
for k, (fs, ttl) in enumerate([("raw", "(a) Raw samples (14 features)"),
                               ("spectral", "(b) 1-s log band power (70 features)")]):
    w = .26
    for i, m in enumerate(models):
        v = [R[fs][s][m]["bal_acc"] for s, _ in schemes]
        ax[k].bar(np.arange(4) + (i - 1) * w, v, w, label=m, color=cols[i])
    ax[k].axhline(.5, color="k", lw=.7, ls="--"); ax[k].set_ylim(0, 1.0)
    ax[k].set_xticks(range(4)); ax[k].set_xticklabels([l for _, l in schemes], fontsize=6.5)
    ax[k].set_title(ttl)
ax[0].set_ylabel("Balanced accuracy (pooled out-of-fold)"); ax[1].legend(loc="upper right", ncol=3, frameon=False); ax[1].set_ylim(0, 1)
fig.tight_layout(); fig.savefig("results/figures/fig_cv.pdf", bbox_inches="tight"); fig.savefig("results/figures/fig_cv.png", bbox_inches="tight", dpi=200)

# Markdown/CSV summary table of all results
import csv
with open("results/model_table.csv", "w", newline="") as f:
    w = csv.writer(f); w.writerow(["features", "scheme", "model", "acc", "bal_acc", "auc"])
    for fs in R:
        for s, _ in schemes:
            for m in models:
                r = R[fs][s][m]; w.writerow([fs, s, m, round(r["acc"], 3), round(r["bal_acc"], 3), round(r["auc"], 3)])
print("done")
