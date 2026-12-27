"""Make a deterministic offline picking simulation. No reservation or robot I/O."""
import argparse
from collections import Counter, defaultdict, deque
import csv
from hashlib import sha256
import io
import json
from pathlib import Path
import re
import sys


def unique_keys(items):
    result = {}
    for key, value in items:
        if key in result:
            raise ValueError(f"JSON 键重复 {key!r}")
        result[key] = value
    return result


def element_id(value, where):
    if not isinstance(value, str) or not re.fullmatch("[0-9]+", value):
        raise ValueError(f"{where} 的 element_id 应为数字字符串")
    return value


def part_color(item, at):
    if not isinstance(item, dict):
        raise ValueError(f"{at} 应为对象")
    part, color = item.get("id"), item.get("color")
    if not isinstance(part, str) or not part.strip():
        raise ValueError(f"{at} 的 id 应为非空字符串")
    if type(color) is not int or color < 0:
        raise ValueError(f"{at} 的 color 应为非负整数")
    return part, color


def check_assembly(doc, bom):
    if "parts" not in doc and "steps" not in doc:
        return None
    if not isinstance(doc.get("parts"), list):
        raise ValueError("装配清单 parts 应为数组")
    parts = [part_color(p, f"parts[{i}]") for i, p in enumerate(doc["parts"])]
    ordered = Counter()
    for row in bom:
        ordered[row["id"], row["color"]] += row["qty"]
    if Counter(parts) != ordered:
        raise ValueError("装配清单 parts 与 bom 的零件、颜色或数量不一致")
    if "steps" not in doc:
        return None
    steps = doc["steps"]
    if not isinstance(steps, list) or not all(isinstance(s, list) and s for s in steps):
        raise ValueError("steps 的每一步应包含非空的零件索引数组")
    indices = [i for step in steps for i in step]
    if any(type(i) is not int for i in indices) or sorted(indices) != list(range(len(parts))):
        raise ValueError("steps 必须恰好覆盖每个零件一次，索引从 0 开始")
    return [Counter(parts[i] for i in step) for step in steps]


def demand(path):
    doc = json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique_keys)
    if not isinstance(doc, dict) or doc.get("format") != "brick-world/v1":
        raise ValueError("需要 brick-world/v1 格式的模组 JSON")
    identity = {}
    for key in ("module_id", "revision"):
        val = doc.get(key)
        if not isinstance(val, str) or not val.strip():
            raise ValueError(f"{key} 应为非空字符串")
        identity[key] = val
    if not isinstance(doc.get("bom"), list) or not doc["bom"]:
        raise ValueError("bom 应为非空数组")

    totals = defaultdict(int)
    bindings = {}
    for i, item in enumerate(doc["bom"]):
        at = f"bom[{i}]"
        part, color = part_color(item, at)
        qty = item.get("qty")
        if type(qty) is not int or qty < 1:
            raise ValueError(f"{at} 的 qty 应为正整数")
        eid = item.get("element_id")
        if eid in (None, ""):
            eid = ""
        else:
            element_id(eid, at)
            if bindings.setdefault(eid, (part, color)) != (part, color):
                raise ValueError(f"同一 element_id {eid} 对应了不同的零件或颜色")
        totals[eid, part, color] += qty
    rows = [dict(id=part, color=color, element_id=eid or None, qty=qty)
            for (eid, part, color), qty in sorted(totals.items())]
    return identity, rows, check_assembly(doc, rows)


def stock_by_element(path):
    by_element = defaultdict(list)
    bins = set()
    with path.open(encoding="utf-8-sig", newline="") as fp:
        reader = csv.reader(fp, strict=True)
        aliases = {"仓位": "bin", "可用数": "available"}
        header = [aliases.get(h.strip(), h.strip()) for h in next(reader, [])]
        if not {"bin", "element_id", "available"}.issubset(header):
            raise ValueError("库存 CSV 需要 bin,element_id,available 三列")
        if len(set(header)) != len(header):
            raise ValueError("库存 CSV 的列名重复")
        for fields in reader:
            if not fields:
                continue
            at = f"库存 CSV 第 {reader.line_num} 行"
            if len(fields) != len(header):
                raise ValueError(f"{at} 列数和表头不同")
            row = dict(zip(header, (x.strip() for x in fields)))
            loc = row["bin"]
            if not loc or not loc.isprintable() or loc in bins:
                raise ValueError(f"{at} 仓位为空、含控制字符或重复 {loc!r}")
            bins.add(loc)
            eid = element_id(row["element_id"], at)
            if not re.fullmatch("[0-9]+", row["available"]):
                raise ValueError(f"{at} 的可用数应为非负整数")
            by_element[eid].append((loc, int(row["available"])))
    return by_element


def demo_stock(bom, short_one):
    output = io.StringIO()
    writer = csv.writer(output, lineterminator="\n")
    writer.writerow(["bin", "element_id", "available"])
    for i, row in enumerate((r for r in bom if r["element_id"]), start=1):
        qty = row["qty"] - int(i == 1 and short_one)
        writer.writerow([f"DEMO-{i:04d}", row["element_id"], qty])
    return output.getvalue()


def split_into_bags(tasks, steps):
    pending = defaultdict(deque)
    for number, contents in enumerate(steps, start=1):
        for pair, qty in contents.items():
            pending[pair].append([number, qty])
    for task in tasks:
        queue = pending[task["id"], task["color"]]
        remaining = task["qty"]
        task["bags"] = []
        while remaining:
            number, needed = queue[0]
            take = min(needed, remaining)
            task["bags"].append({"step": number, "qty": take})
            if take == needed:
                queue.popleft()
            else:
                queue[0][1] -= take
            remaining -= take


def plan(identity, bom, stock, steps=None):
    tasks, shortages, unmapped = [], [], []
    for row in bom:
        eid = row["element_id"]
        if not eid:
            unmapped.append(row)
            continue
        remaining = row["qty"]
        for loc, available in sorted(stock.get(eid, [])):
            take = min(available, remaining)
            if take:
                tasks.append({**row, "bin": loc, "qty": take})
                remaining -= take
            if remaining == 0:
                break
        if remaining:
            shortages.append({**row, "available": row["qty"] - remaining, "missing": remaining})
    blocked = bool(shortages or unmapped)
    if blocked:
        tasks.clear()
    tasks.sort(key=lambda task: task["bin"])
    if steps and tasks:
        split_into_bags(tasks, steps)
    result = {
        "format": "brick-picking-simulation/v1", **identity,
        "simulation_only": True, "dispatch_allowed": False,
        "status": "blocked" if blocked else "ready",
        "requested_qty": sum(row["qty"] for row in bom),
        "planned_qty": sum(task["qty"] for task in tasks),
        "shortages": shortages, "unmapped": unmapped, "tasks": tasks,
    }
    # Stable across repeated runs, BOM row order and inventory row order.
    fingerprint = json.dumps([result, bom], sort_keys=True, separators=(",", ":"))
    result["plan_id"] = "SIM-" + sha256(fingerprint.encode()).hexdigest()[:24]
    for index, task in enumerate(tasks, start=1):
        task["task_id"] = f'{result["plan_id"]}-{index:04d}'
    return result


def main():
    parser = argparse.ArgumentParser(description="本地模拟拣选，不扣库存，不派发任务")
    cmds = parser.add_subparsers(dest="cmd", required=True)
    for name, help_text in (("demo-stock", "按已映射用量生成模拟库存"), ("plan", "生成模拟计划")):
        sub = cmds.add_parser(name, help=help_text, description=help_text)
        sub.add_argument("module", type=Path, help="brick-world/v1 模组 JSON")
        if name == "plan":
            sub.add_argument("stock", type=Path, help="可用库存 CSV")
        else:
            sub.add_argument("--short-one", action="store_true", help="让第一种带色零件少一件")
        sub.add_argument("-o", "--output", type=Path, help="输出文件，默认输出到终端")
    args = parser.parse_args()
    try:
        sources = [args.module] + ([args.stock] if args.cmd == "plan" else [])
        if args.output and args.output.exists() and any(args.output.samefile(p) for p in sources):
            raise ValueError("输出路径与输入文件相同")
        identity, bom, steps = demand(args.module)
        if args.cmd == "demo-stock":
            output = demo_stock(bom, args.short_one)
            blocked = any(not r["element_id"] for r in bom)
            if blocked:
                print("存在未映射的零件，仅为带 element_id 的行生成演示库存", file=sys.stderr)
        else:
            result = plan(identity, bom, stock_by_element(args.stock), steps)
            output = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
            blocked = result["status"] == "blocked"
        if args.output:
            if args.cmd == "demo-stock" and args.output.exists():
                if args.output.read_text(encoding="utf-8") != output:
                    raise ValueError("为避免覆盖已有库存，请指定新的模拟库存文件名")
            else:
                args.output.write_text(output, encoding="utf-8")
        else:
            sys.stdout.write(output)
        return 1 if blocked else 0
    except (ValueError, OSError, csv.Error, RecursionError) as error:
        print(json.dumps({"status": "error", "error": str(error)}, ensure_ascii=False), file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
