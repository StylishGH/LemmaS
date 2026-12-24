"""Refaz a conta de cada exemplo de lema. Uso: python scripts/tools/confere_exemplos_lemas.py [LEMA-0006 ...]

Lê data/repertorio/exemplos_lemas.jsonl e roda o campo `conta` de cada linha, isolado, com prazo.
Precisa de sympy. A conta confere o resultado, não o texto do enunciado: isso ainda pede leitura humana.
"""
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ARQUIVO = Path(__file__).resolve().parents[2] / "data" / "repertorio" / "exemplos_lemas.jsonl"


def conferir(linha):
    try:
        r = subprocess.run([sys.executable, "-I", "-c", linha["conta"]], capture_output=True, text=True, timeout=30)
    except subprocess.TimeoutExpired:
        return linha["codigo"], "passou de 30 s"
    return linha["codigo"], "" if r.returncode == 0 else (r.stderr.strip().splitlines() or ["falhou"])[-1]


def main():
    pedidos = set(sys.argv[1:])
    linhas = [json.loads(t) for t in ARQUIVO.read_text(encoding="utf8").splitlines() if t.strip()]
    linhas = [x for x in linhas if "conta" in x and (not pedidos or x["codigo"] in pedidos)]
    with ThreadPoolExecutor(8) as ex:
        falhas = [(c, e) for c, e in ex.map(conferir, linhas) if e]
    print(f"{len(linhas)} contas, {len(falhas)} com falha")
    for codigo, erro in falhas:
        print(codigo, erro)
    return bool(falhas)


if __name__ == "__main__":
    sys.exit(main())
