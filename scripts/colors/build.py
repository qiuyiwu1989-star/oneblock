#!/usr/bin/env python3
"""Generate offline Rebrickable part/colour/element candidates, with evidence."""
import argparse
import csv
import datetime as dt
import gzip
import hashlib
import json
import re
import subprocess
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ORIGIN = "https://cdn.rebrickable.com/media/downloads/"
SOURCES = ("colors", "parts", "elements", "sets", "inventories", "inventory_parts")


def rows(path):
    with gzip.open(path, "rt", newline="", encoding="utf-8-sig") as stream:
        yield from csv.DictReader(stream)


def prepare(cache, download):
    cache.mkdir(parents=True, exist_ok=True)
    sources = {}
    for name in SOURCES:
        dest = cache / (name + ".csv.gz")
        url = ORIGIN + dest.name
        if download:
            tmp = dest.with_suffix(".tmp")
            subprocess.run(["curl", "--retry", "2", "--max-time", "180", "-fsSL", url,
                            "-o", str(tmp)], check=True)
            next(rows(tmp))  # verify the header and at least one row before use
            tmp.replace(dest)
        if not dest.exists():
            raise SystemExit(f"Missing {dest}. Use --download to refresh Rebrickable files.")
        blob = dest.read_bytes()
        stamp = int.from_bytes(blob[4:8], "little")
        sources[name] = {
            "url": url,
            "sha256": hashlib.sha256(blob).hexdigest(),
            "gzip_timestamp_utc": dt.datetime.utcfromtimestamp(stamp).isoformat() + "Z",
        }
    return sources


def catalog(cache, requested):
    colors = {r["id"]: {"name": r["name"], "hex": "#" + r["rgb"],
                        "transparent": r["is_trans"] == "True"}
              for r in rows(cache / "colors.csv.gz") if int(r["id"]) >= 0}
    names = {r["part_num"]: r["name"] for r in rows(cache / "parts.csv.gz")
             if r["part_num"] in requested}
    choices = defaultdict(list)
    designs = {}
    for r in rows(cache / "elements.csv.gz"):
        part, color = r["part_num"], r["color_id"]
        element, design = r["element_id"], r["design_id"]
        if part not in names or not design or color not in colors:
            continue
        if not design.isdecimal() or not element.isdecimal() or element in designs:
            raise ValueError(f"Conflicting or non-numeric ID {r}")
        designs[element] = design
        choices[part, color].append(element)
    return colors, names, choices, designs


def matches(cache, choices, until):
    # Match only at the granularity actually present in the inventory.
    # The image basename, where present, is a sorting hint, not an ID witness.
    years = {r["set_num"]: int(r["year"]) for r in rows(cache / "sets.csv.gz")
             if 1949 <= int(r["year"]) <= until and int(r["num_parts"]) > 0}
    inv = {r["id"]: r["set_num"] for r in rows(cache / "inventories.csv.gz")
           if r["set_num"] in years}
    sets = defaultdict(set)
    image_tag = set()
    for r in rows(cache / "inventory_parts.csv.gz"):
        pair = r["part_num"], r["color_id"]
        if pair not in choices or r["is_spare"] != "False":
            continue
        number = inv.get(r["inventory_id"])
        if not number:
            continue
        sets[pair].add(number)
        m = re.search(r"/elements/(\d+)\.", r["img_url"])
        if m and m[1] in choices[pair]:
            image_tag.add(m[1])
    return sets, years, image_tag


def build(cache, output, download, until):
    requested = set((HERE / "parts.txt").read_text().split())
    source_meta = prepare(cache, download)
    colors, names, choices, designs = catalog(cache, requested)
    with (HERE / "official_checks.csv").open(newline="") as stream:
        checks = {r["element_id"]: r for r in csv.DictReader(stream)}
    for element, check in checks.items():
        key = check["part_num"], check["color_id"]
        if element not in choices.get(key, ()):
            raise ValueError(f"LEGO reference and catalog disagree for {key}: {element}")
    sets, years, image_tag = matches(cache, choices, until)
    index = {}
    paired = set()
    records = []
    for part, color in sorted(choices, key=lambda pair: (pair[0], int(pair[1]))):
        pair = part, color
        numeric = re.match(r"^\d+", part)
        main_design = numeric.group(0) if numeric else None
        ranked = sorted(choices[pair], key=lambda e: (
            e not in checks, designs[e] != main_design, e not in image_tag, int(e)
        ))
        examples = sets.get(pair)
        example = max(examples, key=lambda s: (years[s], s)) if examples else ""
        if examples:
            index.setdefault(part, {})[color] = ranked
            paired.update(ranked)
        for rank, eid in enumerate(ranked, start=1):
            proof = checks.get(eid, {})
            records.append([
                part, color, colors[color]["name"], eid, designs[eid],
                rank if examples else "", len(examples or ()), example,
                years.get(example, ""), proof.get("evidence", ""), proof.get("url", ""),
            ])
    used_colors = {c for group in index.values() for c in group}
    data = {
        "source": "Rebrickable (https://rebrickable.com/downloads/)",
        "colors": {c: colors[c] for c in sorted(used_colors, key=int)},
        "parts": index,
        "designs": {e: designs[e] for e in sorted(paired, key=int)},
    }
    counts = {
        "requested_ids": len(requested), "indexed_rb_parts": len(index),
        "colors": len(used_colors), "part_color_pairs": len(sets),
        "element_candidates": len(paired), "official_lookups": len(checks),
        "excluded_pairs_without_set": len(choices) - len(sets),
    }
    meta = {
        "source": data["source"], "files": source_meta, "max_set_year": until,
        "summary": counts, "unknown_part_nums": sorted(requested - names.keys()),
        "parts_without_eligible_pair": sorted(names.keys() - index.keys()),
    }
    output.mkdir(parents=True, exist_ok=True)
    for filename, obj in (("elements.json", data), ("sources.json", meta)):
        (output / filename).write_text(
            json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    with (output / "evidence.csv").open("w", newline="", encoding="utf-8") as stream:
        writer = csv.writer(stream)
        writer.writerow(["part_num", "color_id", "color_name", "element_id", "design_id",
                         "rank", "set_count", "example_set", "example_year",
                         "official_evidence", "official_url"])
        writer.writerows(records)
    print(json.dumps(counts))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=ROOT / ".cache" / "rebrickable")
    parser.add_argument("--output", type=Path, default=ROOT / "data" / "colors")
    parser.add_argument("--download", action="store_true", help="Refresh public CSV archives")
    parser.add_argument("--until", type=int, default=dt.date.today().year,
                        help="Last inclusive inventory year")
    args = parser.parse_args()
    build(args.cache, args.output, args.download, args.until)
