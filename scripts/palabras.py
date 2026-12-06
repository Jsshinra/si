"""Genera los tiempos de cada palabra para los subtítulos.

  python3 scripts/palabras.py estimar src/X-guion.json src/X-palabras.json
      Reparte las palabras de cada línea del guion entre su inicio y el de la siguiente (sin voz todavía).
  python3 scripts/palabras.py stt stt.json src/X-palabras.json
      Usa los tiempos exactos del reconocimiento de voz de ElevenLabs (cuando ya está la voz).
"""
import json, re, sys

modo, entrada, salida = sys.argv[1:4]
palabras = []
if modo == "estimar":
    g = json.load(open(entrada))
    lineas = g["lineas"]
    for i, l in enumerate(lineas):
        ini = l["t"]
        fin = (lineas[i + 1]["t"] if i + 1 < len(lineas) else g["fin"]) - 0.35
        ws = re.sub(r"\[[^\]]*\]", "", l["txt"]).split()
        pesos = [len(w) + 3 for w in ws]
        total = sum(pesos)
        t = ini
        for w, p in zip(ws, pesos):
            d = (fin - ini) * p / total
            palabras.append({"w": w, "s": round(t, 3), "e": round(t + d * 0.85, 3)})
            t += d
else:
    d = json.load(open(entrada))
    for w in d["words"]:
        if w.get("type") == "word":
            palabras.append({"w": w["text"], "s": w["start"], "e": w["end"]})
json.dump(palabras, open(salida, "w"), ensure_ascii=False, indent=0)
print(len(palabras), "palabras ->", salida)
