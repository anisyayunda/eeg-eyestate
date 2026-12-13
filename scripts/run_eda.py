"""Exploratory analysis: quality control, structure, spectral/Berger effect.

Usage:  python scripts/run_eda.py --data data/eeg-headset-01.csv
Outputs -> results/eda.json, results/*.csv, results/figures/*.pdf|png
"""
import argparse, json, pathlib, sys
import numpy as np, pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from scipy.stats import mannwhitneyu
from numpy.lib.stride_tricks import sliding_window_view
from scipy.signal import welch

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))
from eeg_eyestate import data as D
from eeg_eyestate import spectral as S

plt.rcParams.update({"font.size": 8, "axes.titlesize": 8, "axes.labelsize": 8,
                     "xtick.labelsize": 7, "ytick.labelsize": 7,
                     "legend.fontsize": 7, "figure.dpi": 150,
                     "axes.spines.top": False, "axes.spines.right": False})
C_OPEN, C_CLOSED = "#2b8cbe", "#d95f0e"

ap = argparse.ArgumentParser()
ap.add_argument("--data", default="data/eeg-headset-01.csv")
ap.add_argument("--out", default="results")
a = ap.parse_args()
out = pathlib.Path(a.out); fig_dir = out / "figures"; fig_dir.mkdir(parents=True, exist_ok=True)

def save(fig, name):
    fig.savefig(fig_dir / f"{name}.pdf", bbox_inches="tight")
    fig.savefig(fig_dir / f"{name}.png", bbox_inches="tight", dpi=200)
    plt.close(fig)

def bh(p):
    p = np.asarray(p); n = len(p); o = np.argsort(p)
    q = np.empty(n); q[o] = np.minimum.accumulate((p[o] * n / np.arange(1, n + 1))[::-1])[::-1]
    return np.minimum(q, 1)

res = {}
df = D.load(a.data)
Xraw = df[D.CHANNELS]; y = df[D.LABEL].to_numpy()
res["shape"] = list(df.shape)
res["n_missing"] = int(df.isna().sum().sum())
res["n_duplicate_rows"] = int(df.duplicated().sum())
res["class_balance"] = {"open(0)": float((y == 0).mean()), "closed(1)": float((y == 1).mean())}
res["duration_s"] = len(df) / D.FS

# ---- 1. Quality control -------------------------------------------------
sens = {t: int(len(D.find_corrupt_rows(Xraw, t))) for t in (300, 500, 1000, 2000, 5000)}
X, y, bad = D.clean(df)
res["corrupt_rows"] = bad.tolist(); res["corrupt_threshold_sensitivity"] = sens
res["raw_max_per_channel"] = Xraw.max().round(0).to_dict()
res["clean_range_per_channel"] = {c: [float(X[c].min()), float(X[c].max())] for c in D.CHANNELS}
desc = X.describe().T[["mean", "std", "min", "50%", "max"]].round(1)
desc.insert(0, "raw_std", Xraw.std().round(1)); desc.to_csv(out / "channel_summary.csv")

# ---- 2. Temporal structure ---------------------------------------------
seg = D.segment_ids(y); T = D.segment_table(y); T.to_csv(out / "segments.csv", index=False)
res["n_segments"] = int(len(T))
res["segment_median_len_s"] = {"open": float(T[T.label == 0].duration_s.median()),
                               "closed": float(T[T.label == 1].duration_s.median())}
res["segment_len_range_s"] = [float(T.duration_s.min()), float(T.duration_s.max())]
res["label_persistence_P(y_t=y_t+1)"] = float((y[1:] == y[:-1]).mean())
res["lag1_autocorr_median_levels"] = float(np.median([X[c].autocorr(1) for c in D.CHANNELS]))
res["lag1_autocorr_median_diffs"] = float(np.median([X[c].diff().autocorr(1) for c in D.CHANNELS]))

fig, ax = plt.subplots(2, 1, figsize=(7.0, 3.6), gridspec_kw={"height_ratios": [2, 1]})
t = np.arange(len(X)) / D.FS
for _, r in T.iterrows():
    ax[0].axvspan(r.start / D.FS, (r.start + r.n) / D.FS, color=C_CLOSED if r.label else C_OPEN, alpha=.18, lw=0)
ax[0].plot(t, X["O1"], lw=.5, color="k"); ax[0].set_ylabel("O1 (device units)")
ax[0].set_xlabel("Time (s)"); ax[0].set_xlim(0, t[-1])
ax[0].set_title("(a) Cleaned O1 signal; shading = eyes open (blue) / closed (orange)")
ax[1].bar(T.seg, T.duration_s, color=[C_CLOSED if l else C_OPEN for l in T.label])
ax[1].set_xlabel("Segment index"); ax[1].set_ylabel("Duration (s)")
ax[1].set_title("(b) 24 contiguous label segments (strongly unequal lengths)")
fig.tight_layout(); save(fig, "fig_overview")

# ---- 3. Channel relations ----------------------------------------------
corr_lvl = X.corr(); corr_dif = X.diff().dropna().corr()
res["mean_abs_offdiag_corr_levels"] = float((corr_lvl.abs().values[np.triu_indices(14, 1)]).mean())
res["mean_abs_offdiag_corr_diffs"] = float((corr_dif.abs().values[np.triu_indices(14, 1)]).mean())
fig, ax = plt.subplots(1, 2, figsize=(7.0, 3.1))
for k, (cm, ttl) in enumerate([(corr_lvl, "(a) Levels (dominated by drift)"),
                               (corr_dif, "(b) First differences")]):
    im = ax[k].imshow(cm.values, vmin=-1, vmax=1, cmap="RdBu_r")
    ax[k].set_xticks(range(14)); ax[k].set_xticklabels(D.CHANNELS, rotation=90)
    ax[k].set_yticks(range(14)); ax[k].set_yticklabels(D.CHANNELS); ax[k].set_title(ttl)
    for s in ax[k].spines.values(): s.set_visible(False)
fig.colorbar(im, ax=ax, shrink=.8, label="Pearson r"); save(fig, "fig_corr")

# ---- 4. Raw amplitude level vs. eye state (segment-level) --------------
medians = X.groupby(seg).median(); lab = T.set_index("seg").label
rows = []
for c in D.CHANNELS:
    cl, op = medians.loc[lab == 1, c], medians.loc[lab == 0, c]
    u = mannwhitneyu(cl, op); rows.append((c, cl.mean() - op.mean(), u.statistic / (len(cl) * len(op)), u.pvalue))
raw_stats = pd.DataFrame(rows, columns=["channel", "delta_closed_minus_open", "auc", "p"])
raw_stats["q_bh"] = bh(raw_stats.p); raw_stats.round(4).to_csv(out / "raw_level_stats.csv", index=False)

# ---- 5. Spectral features and Berger effect (segment-level stats) ------
WIN = 128
starts, F = S.log_bandpower(X.to_numpy(), WIN, WIN)
wseg = S.window_labels(starts, WIN, seg); keep = wseg >= 0
F, wseg = F[keep], wseg[keep]; wy = lab.loc[wseg].to_numpy()
res["spectral_windows"] = {"n": int(len(wy)), "n_closed": int(wy.sum()),
                           "segments_used": int(len(np.unique(wseg))),
                           "segments_dropped_shorter_than_1s": int(len(T) - len(np.unique(wseg)))}
segmean = pd.DataFrame(F.reshape(len(F), -1)).groupby(wseg).mean()
slab = lab.loc[segmean.index].to_numpy()
names = [(c, b) for c in D.CHANNELS for b in S.BANDS]
rows = []
for j, (c, b) in enumerate(names):
    cl, op = segmean.loc[slab == 1, j], segmean.loc[slab == 0, j]
    u = mannwhitneyu(cl, op)
    rows.append((c, b, u.statistic / (len(cl) * len(op)), u.pvalue, 10 * (cl.mean() - op.mean())))
bs = pd.DataFrame(rows, columns=["channel", "band", "auc_closed_gt_open", "p", "delta_dB"])
bs["q_bh"] = bh(bs.p); bs.round(4).to_csv(out / "band_stats.csv", index=False)
res["spectral_segment_counts"] = {"closed": int((slab == 1).sum()), "open": int((slab == 0).sum())}
res["n_sig_q<0.05"] = int((bs.q_bh < .05).sum()); res["n_tests"] = int(len(bs))
res["sig_by_band"] = bs[bs.q_bh < .05].groupby("band").size().to_dict()
top = bs.sort_values("p").head(8); res["top_features"] = top.round(4).to_dict("records")

A = bs.pivot(index="channel", columns="band", values="auc_closed_gt_open").loc[D.CHANNELS, list(S.BANDS)]
Q = bs.pivot(index="channel", columns="band", values="q_bh").loc[D.CHANNELS, list(S.BANDS)]
fig, ax = plt.subplots(figsize=(3.5, 3.4))
im = ax.imshow(A.values, cmap="PuOr_r", vmin=0, vmax=1, aspect="auto")
ax.set_xticks(range(5)); ax.set_xticklabels(S.BANDS); ax.set_yticks(range(14)); ax.set_yticklabels(D.CHANNELS)
for i in range(14):
    for j in range(5):
        ax.text(j, i, f"{A.values[i, j]:.2f}" + ("*" if Q.values[i, j] < .05 else ""),
                ha="center", va="center", fontsize=6)
fig.colorbar(im, label="AUC (closed > open)", shrink=.8)
ax.set_title("Segment-level effect; * = BH q<0.05"); save(fig, "fig_bandauc")

# ---- 6. Peri-event alpha at occipito-parietal channels ------------------
occ = ["O1", "O2", "P"]; alo, ahi = S.BANDS["alpha"]; PW = 64
Wn = sliding_window_view(X[occ].to_numpy(), PW, axis=0)            # (n-PW+1, 3, PW)
f, P = welch(Wn, fs=D.FS, nperseg=PW, detrend="linear", axis=-1)
m = (f >= alo) & (f < ahi); alpha_ts = np.log10(P[..., m].sum(-1) + 1e-12).mean(1)  # per window start
cent = np.arange(len(alpha_ts)) + PW // 2
bnd = np.flatnonzero(np.diff(seg)) + 1; lens = T.n.to_numpy()
K = np.arange(-24, 25); out_tr = {0: [], 1: []}
for i, b in enumerate(bnd):
    if lens[i] < 256 or lens[i + 1] < 256: continue
    idx = b + K * 8 - PW // 2
    if idx.min() < 0 or idx.max() >= len(alpha_ts): continue
    s = alpha_ts[idx]; s = s - s[K <= -4].mean()
    out_tr[int(T.label[i + 1])].append(10 * s)      # dB re pre-transition baseline
res["peri_event_n"] = {"open_to_closed": len(out_tr[1]), "closed_to_open": len(out_tr[0])}
fig, ax = plt.subplots(1, 2, figsize=(7.0, 2.4), sharey=True)
for k, (key, ttl, col) in enumerate([(1, "Eyes open \u2192 closed", C_CLOSED), (0, "Eyes closed \u2192 open", C_OPEN)]):
    arr = np.array(out_tr[key]); mu = arr.mean(0); se = arr.std(0, ddof=1) / np.sqrt(len(arr))
    ax[k].plot(K * 8 / D.FS, mu, color=col); ax[k].fill_between(K * 8 / D.FS, mu - se, mu + se, color=col, alpha=.25)
    ax[k].axvline(0, color="k", ls="--", lw=.7); ax[k].axhline(0, color="gray", lw=.5)
    ax[k].set_title(f"{ttl} (n={len(arr)})"); ax[k].set_xlabel("Time from transition (s)")
    res[f"alpha_dB_post_minus_pre_{ttl.split()[1]}_{ttl.split()[-1]}"] = float(arr[:, K >= 4].mean() - arr[:, K <= -4].mean())
ax[0].set_ylabel("Occipito-parietal alpha\n(dB vs. baseline)"); fig.tight_layout(); save(fig, "fig_peri")

# per-channel mean alpha difference (dB) at O1/O2/P, windows level, descriptive
bb = bs[(bs.band == "alpha")].set_index("channel").delta_dB.round(2).to_dict(); res["alpha_delta_dB_by_channel"] = bb

(out / "eda.json").write_text(json.dumps(res, indent=2, default=float))
print(json.dumps(res, indent=1, default=float)[:6000])
