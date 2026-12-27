"""Check the generated color catalog offline. No network calls or order actions."""
import csv
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE.parents[1] / "data" / "colors"


def check(ok, message):
    if not ok:
        raise ValueError(message)


def verify():
    doc = json.loads((DATA / "elements.json").read_text())
    counts = json.loads((DATA / "sources.json").read_text())["summary"]
    with (HERE / "official_checks.csv").open(newline="") as stream:
        official = {r["element_id"]: r for r in csv.DictReader(stream)}
    with (DATA / "evidence.csv").open(newline="") as stream:
        evidence = list(csv.DictReader(stream))
    pairs = set()
    ids = set()
    for r in evidence:
        eid = r["element_id"]
        part, color = r["part_num"], r["color_id"]
        if not r["rank"]:
            check(int(r["set_count"]) == 0 and eid not in doc["designs"], eid)
            continue
        check(int(r["set_count"]) > 0 and r["example_set"] and r["example_year"], eid)
        check(eid not in ids and eid.isdecimal(), eid)
        ids.add(eid)
        pairs.add((part, color))
        check(doc["parts"][part][color][int(r["rank"])-1] == eid, eid)
        check(doc["designs"][eid] == r["design_id"], eid)
        check(doc["colors"][color]["name"] == r["color_name"], eid)
        if eid in official:
            ref = official[eid]
            check((part, color) == (ref["part_num"], ref["color_id"]), eid)
            check(r["official_url"] == ref["url"], eid)
    for code, spec in doc["colors"].items():
        check(code.isdecimal() and re.fullmatch(r"#[a-fA-F0-9]{6}", spec["hex"]), code)
        check(isinstance(spec["transparent"], bool), code)
    all_eids = [e for colors in doc["parts"].values() for options in colors.values() for e in options]
    check(len(all_eids) == len(ids) == counts["element_candidates"], "Element count")
    check(ids == set(doc["designs"]) == set(all_eids), "Element coverage")
    check(set(official) <= ids and len(official) == counts["official_lookups"], "LEGO checks")
    check(len(pairs) == counts["part_color_pairs"], "Pair count")
    check(len(doc["colors"]) == counts["colors"], "Color count")
    check(len(doc["parts"]) == counts["indexed_rb_parts"], "Part count")
    check(doc["parts"]["3001"]["4"][0] == "300121", "Red brick mismatch")
    check(doc["parts"]["3020"]["2"][0] == "302028", "Green plate mismatch")
    check(doc["parts"]["3069b"]["14"][0] == "306924", "Yellow tile mismatch")
    with (DATA / "origin_check.csv").open(newline="") as stream:
        origin = list(csv.DictReader(stream))
    check(len(origin) == len({r["element_id"] for r in origin}) == 40, "Origin line count")
    check(sum(int(r["qty"]) for r in origin) == 123, "Origin piece count")
    for r in origin:
        eid = r["element_id"]
        check(doc["parts"][r["rb_part"]][r["color_id"]][0] == eid, eid)
        check(doc["designs"][eid] == r["design_id"], eid)
        check(official[eid]["url"] == r["official_url"], eid)
        check(official[eid]["evidence"] == r["official_evidence"], eid)
    print(f"OK: {len(ids)} elements, {len(pairs)} pairs, {len(official)} official checks")


if __name__ == "__main__":
    verify()
