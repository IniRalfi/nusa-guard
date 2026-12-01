# -*- coding: utf-8 -*-
"""predictor.py - Fungsi prediksi Sistem Moderasi Konten (Kelompok 5)

Satu folder dengan file ini harus ada:
  model_moderasi_kel5.joblib, kamus_gaul_dari_hs_bersih.csv, daftar_situs_judi.csv

Pemakaian:
    from predictor import prediksi
    prediksi("Slot gacor daftar di dora77 sekarang")   # -> ("spam", 0.93)
"""
import os
import re
import joblib
import pandas as pd

try:
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
except NameError:          # dijalankan di sel Colab
    BASE_DIR = os.getcwd()

def _path(nama):
    p = os.path.join(BASE_DIR, nama)
    if not os.path.exists(p):
        raise FileNotFoundError(f"File '{nama}' tidak ditemukan di {BASE_DIR}.")
    return p

model = joblib.load(_path("model_moderasi_kel5.joblib"))

_kamus_df = pd.read_csv(_path("kamus_gaul_dari_hs_bersih.csv"))
KAMUS = dict(zip(_kamus_df["slang"].astype(str), _kamus_df["baku"].astype(str)))

# Pola nama situs judi: toleran terhadap spasi di antara huruf dan angka pengganti huruf
_LEET = {"o": "[o0]", "i": "[i1l]", "e": "[e3]", "a": "[a4]", "s": "[s5]", "g": "[g9]", "b": "[b8]", "t": "[t7]"}
def _pola_situs(nama):
    return r"\s?".join(_LEET.get(c, re.escape(c)) for c in nama)

_situs = sorted({str(s).lower().strip() for s in pd.read_csv(_path("daftar_situs_judi.csv"))["situs"]
                 if str(s).strip()}, key=len, reverse=True)
_RX_SITUS = re.compile(r"(?<![a-z0-9])(?:" + "|".join(_pola_situs(s) for s in _situs) + r")(?![a-z0-9])")

def bersihkan_teks(teks):
    """Praproses yang sama dengan data latih."""
    t = str(teks).lower()
    t = re.sub(r"http\S+|www\.\S+", " ", t)                 # link
    t = re.sub(r"@\w+", " ", t)                             # mention
    t = re.sub(r"\b\d{1,2}:\d{2}\b", " ", t)                # jam
    t = re.sub(r"(?<=\d)[.,](?=\d{3}\b)", "", t)            # 30.000 -> 30000
    t = re.sub(r"[^\x00-\x7F]+", " ", t)                    # emoji / huruf aneh
    t = re.sub(r"[^a-z0-9\s]", " ", t)                      # tanda baca -> spasi
    t = re.sub(r"([a-z])\1{2,}", r"\1\1", t)                # huruf berulang 3x+ -> 2
    t = re.sub(r"(?<=[a-z])[013](?=[a-z])", lambda m: {"0": "o", "1": "i", "3": "e"}[m.group()], t)  # p3nipu -> penipu
    t = re.sub(r"\s+", " ", t).strip()
    t = " ".join(KAMUS.get(w, w) for w in t.split())        # bakukan slang
    t = _RX_SITUS.sub("situsjudi", t)                       # tutup nama situs judi
    return re.sub(r"\s+", " ", t).strip()

def prediksi(teks: str) -> tuple:
    """Return (label, skor_keyakinan). Label: "hate_speech", "spam", atau "aman"."""
    if teks is None or not str(teks).strip():
        return ("aman", 1.0)
    siap = bersihkan_teks(teks) or str(teks).lower().strip()
    proba = model.predict_proba([siap])[0]
    i = int(proba.argmax())
    return (str(model.classes_[i]), round(float(proba[i]), 2))

if __name__ == "__main__":
    for k in ["Dsar p3nipu, brani nya cuman ngumpet di blakang keyboard!!1!",
              "Cek IG kita kak, sedia peninggi badan ampuh naik 10cm dlm seminggu.",
              "Semangat terus bang, kontennya selalu mengedukasi."]:
        print(k, "->", prediksi(k))
