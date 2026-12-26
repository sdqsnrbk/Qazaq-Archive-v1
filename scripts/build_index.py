"""Validate all records before replacing the public search index."""
import json
import re
import sys
from datetime import date
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"
FIELDS = "id category_id full_name headline date location".split()
MEDIA = {
    "videos": "title url source_type date note",
    "photos": "url source_url caption date",
    "articles": "title publisher url date",
}


def strings(obj, keys):
    if not isinstance(obj, dict):
        raise ValueError("expected an object")
    for key in keys:
        if not isinstance(obj.get(key), str):
            raise ValueError(f"missing or invalid string: {key}")


def build():
    rows, seen = [], {}
    categories = {c["id"] for c in json.loads((DATA / "categories.json").read_text("utf8"))}
    for path in sorted((DATA / "records").rglob("*.json")):
        try:
            obj = json.loads(path.read_text("utf8"))
            strings(obj, FIELDS + ["summary"])
            key = obj["id"]
            if not re.fullmatch("[a-z0-9-]+", key):
                raise ValueError("invalid id")
            if key in seen:
                raise ValueError(f"duplicate id {key}, also in {seen[key]}")
            seen[key] = path.name
            if obj["category_id"] not in categories:
                raise ValueError("unknown category_id")
            if date.fromisoformat(obj["date"]).isoformat() != obj["date"]:
                raise ValueError("expected YYYY-MM-DD")
            for kind, fields in MEDIA.items():
                if not isinstance(obj.get(kind), list):
                    raise ValueError(f"missing or invalid array: {kind}")
                for item in obj[kind]:
                    strings(item, fields.split())
                    if kind == "videos" and item["source_type"] not in ("embed", "self_hosted"):
                        raise ValueError("invalid source_type")
            rows.append({field: obj[field] for field in FIELDS})
        except ValueError as exc:
            raise SystemExit(f"{path.name}: {exc}") from exc

    # Delay filename checks so duplicate IDs always receive a specific error.
    for key, filename in seen.items():
        if filename != key + ".json":
            sys.exit(f"{filename}: expected {key}.json")
    rows.sort(key=lambda row: row["id"])
    rows.sort(key=lambda row: row["date"], reverse=True)
    (DATA / "index.json").write_text(
        json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )


if __name__ == "__main__":
    build()
