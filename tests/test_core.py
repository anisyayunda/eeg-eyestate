import numpy as np, pandas as pd, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))
from eeg_eyestate import data as D, spectral as S


def _toy(n=600):
    rng = np.random.default_rng(0)
    df = pd.DataFrame(4200 + rng.normal(0, 5, (n, 14)), columns=D.CHANNELS)
    df[D.LABEL] = (np.arange(n) // 100) % 2
    return df


def test_corrupt_rows_detected_and_interpolated():
    df = _toy(); df.loc[50, "O1"] = 5e5
    X, y, bad = D.clean(df)
    assert bad.tolist() == [50]
    assert abs(X.loc[50, "O1"] - 4200) < 50 and not X.isna().any().any()


def test_segments():
    y = _toy()[D.LABEL].to_numpy(); t = D.segment_table(y)
    assert len(t) == 6 and (t.n == 100).all()


def test_alpha_power_peaks_for_10hz_sine():
    t = np.arange(1024) / D.FS
    x = np.tile(np.sin(2 * np.pi * 10 * t)[:, None], (1, 2))
    _, F = S.log_bandpower(x, 128, 128)
    assert F[..., list(S.BANDS).index("alpha")].mean() > F[..., list(S.BANDS).index("beta")].mean() + 3
