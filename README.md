# EEG Eye-State: Why 96 % Accuracy Is Not What It Seems

Reproducible analysis of the Emotiv EPOC eye-state EEG recording
(14,980 samples x 14 channels, one subject, ~117 s). Main result: a kNN reaches
**96.3 %** balanced accuracy with random k-fold CV but only **48.5 %** (chance)
once temporal leakage is removed; no spectral or amplitude feature separates
open/closed eyes at the segment level (0/70 tests, BH q < 0.05).

## Quick start
```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# place eeg-headset-01.csv in data/  (see data/README.md)
make all          # EDA + models + permutation null + figures (~10 min on 1 CPU core)
make test         # unit tests
make audit        # the shareable leakage-audit tool (~7 s)
```

## Layout
| Path | Purpose |
|---|---|
| `src/eeg_eyestate/data.py` | loading, corrupt-sample QC, label segmentation |
| `src/eeg_eyestate/spectral.py` | Welch log band-power features |
| `src/eeg_eyestate/models.py` | models + 4 validation schemes (random, contiguous, LOSO, LOSO+buffer) |
| `src/eeg_eyestate/audit.py` | **CLI tool**: `python -m eeg_eyestate.audit file.csv --label eye_state` |
| `scripts/run_eda.py` | QC, temporal structure, band statistics, peri-event analysis |
| `scripts/run_models.py` | validation-scheme comparison -> `results/models.json` |
| `scripts/run_permutation.py` | segment-level permutation null |
| `scripts/make_figures.py` | CV-comparison figure and table |
| `results/` | all numbers (`*.json`, `*.csv`) and figures (`figures/`) |
| `paper/main.tex` | IEEE-format paper (Overleaf-ready) |
| `slides/` | `eeg-eyestate-slides.pptx` + `build_slides.js` (pptxgenjs; set the two `LINKS` at the top, then `node slides/build_slides.js`) |

All randomness is seeded (seed 0). Runtimes were measured on a single CPU core.

## Paper
`paper/main.tex` uses the standard `IEEEtran` conference class (included in Overleaf's TeX Live). Upload `paper/` as a new Overleaf project; the compiled PDF is `paper/main.pdf`.

## Assumptions to be aware of
* Sampling rate 128 Hz is inferred from the UCI documentation (14,980 samples ~ 117 s); it is not stored in the CSV.
* Column `P` is treated as the Emotiv P7 electrode.
* Corrupt samples (4 rows with values up to ~7x10^5) are replaced by linear interpolation.

## Citation / data source
Rösler & Suendermann (2013), *A First Step towards Eye State Prediction Using EEG*, AIHLS.
Kaggle mirror: <https://www.kaggle.com/datasets/ppb00x/eeg-neuroheadset>.
