"""Importa i nomi degli articoli nei cataloghi senza modificare gli articoli."""
import json
from pathlib import Path
import tomllib
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
CATALOGS = {"fotografi": "photographers", "autori": "authors", "tag": "tags"}


def key(value):
    return unicodedata.normalize("NFC", value.strip()).casefold()


def synchronize():
    pending = {}
    articles = []
    for path in sorted((ROOT / "content/articoli").rglob("*.md")):
        parts = path.read_text(encoding="utf-8").split("+++", 2)
        if len(parts) == 3:
            articles.append(tomllib.loads(parts[1]))
    for name, field in CATALOGS.items():
        path = ROOT / "data/cataloghi" / f"{name}.json"
        rows = json.loads(path.read_text(encoding="utf-8")) if path.exists() else []
        known = {key(row["title"]): row for row in rows}
        if len(known) != len(rows):
            raise ValueError(f"{name}: nomi duplicati nel catalogo")
        for article in articles:
            for value in article.get(field, []):
                normalized = key(value)
                if normalized in known and known[normalized]["title"] != value:
                    raise ValueError(f"{name}: varianti da verificare prima dell'importazione: {value}")
                if normalized not in known:
                    known[normalized] = {"title": value, "label": value, "identity": value}
        pending[path] = json.dumps(sorted(known.values(), key=lambda row: key(row["title"])), ensure_ascii=False, indent=2) + "\n"
    for path, content in pending.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.exists() or path.read_text(encoding="utf-8") != content:
            path.write_text(content, encoding="utf-8")


if __name__ == "__main__":
    synchronize()
