PY ?= python3
all: eda models perm figs
eda:    ; $(PY) scripts/run_eda.py
models: ; $(PY) scripts/run_models.py
perm:
	$(PY) scripts/run_permutation.py --sets spectral alpha --n-perm 200
	$(PY) scripts/run_permutation.py --sets raw --n-perm 50
figs:   ; $(PY) scripts/make_figures.py
test:   ; $(PY) -m pytest -q tests
audit:  ; PYTHONPATH=src $(PY) -m eeg_eyestate.audit data/eeg-headset-01.csv
