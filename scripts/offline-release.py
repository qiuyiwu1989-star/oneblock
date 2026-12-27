#!/usr/bin/env python3
"""Assemble the offline directory using a reviewed file inventory."""

import argparse
import os
from pathlib import Path, PurePosixPath
import re
import sqlite3
import stat
import subprocess
import sys
import tempfile
from urllib.parse import urlsplit, unquote
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
TOP = "积木工厂"
FOLDERS = ("web", "vendor", "scripts", "data", "docs", "samples", "output", "outputs", "海风生日街", "publish")
PAGES = ("开始游玩.html", "street.html", "index.html", "照片工坊.html",
         "实物试拼记录台.html", "组合实验室.html")
COMMANDS = ("打开交接台.command", "启动共建.command", "体验双端沙盘.command", "安装本机AI.command")
SKIP = {"__pycache__", "node_modules", "orders", "rooms", "fulfillment-progress",
        "market-snapshots", "post", "cobuild", "relay", "exhibitions", "retail",
        "towers", "tmp", "dist", "build"}
PRIVATE = re.compile(rb'(?i)(?:[#&?]street=|(?:receipt|token|privateKey)"\s*:\s*")[\w-]{28,}|X-Amz-Signature=[0-9a-f]{20,}')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def collect():
    paths = {ROOT / name for name in (*PAGES, *COMMANDS, "README.md", "AGENTS.md")}
    for d in FOLDERS:
        require((ROOT / d).is_dir() and not (ROOT / d).is_symlink(), "源目录缺失或为链接 " + d)
        for base, dirs, files in os.walk(ROOT / d, followlinks=False):
            dirs[:] = [v for v in dirs if not v.startswith(".") and v not in SKIP]
            require(all(not (Path(base) / s).is_symlink() for s in dirs), "源目录中含链接")
            for fn in files:
                if not fn.startswith(".") and not fn.endswith((".pyc", ".part", "~")):
                    paths.add(Path(base) / fn)
    for p in paths:
        require(p.is_file() and not p.is_symlink(), "缺少文件或不支持链接 " + p.name)
        require(p.suffix not in {".gguf", ".key", ".pem", ".log", ".bak"}, "非公开文件 " + p.name)
        if p.suffix == ".sqlite":
            require(p == ROOT / "data/bricks.sqlite", "未登记数据库")
            with sqlite3.connect(p.as_uri() + "?mode=ro", uri=True) as db:
                require(db.execute("SELECT count(*) FROM measurements").fetchone()[0] == 0,
                        "检测到测量记录。请先在干净副本重建仅含公开资料的数据库。")
        if p.suffix in {".html", ".md", ".json", ".txt", ".js", ".csv", ".cjs", ".py"}:
            require(not PRIVATE.search(p.read_bytes()), "请复核凭据 " + p.name)
    return sorted(paths)


def references(root):
    count = 0
    missing = []
    for p in [root / "README.md", *(root / "docs").rglob("*.md"), *(root / n for n in PAGES)]:
        pattern = r'\]\(([^)]+)\)' if p.suffix == ".md" else r'(?:src|href)="([^"]+)"'
        for link in re.findall(pattern, p.read_text(encoding="utf8")):
            u = urlsplit(link)
            if u.scheme or u.netloc or not u.path:
                continue
            f = (p.parent / unquote(u.path)).resolve()
            if root not in f.parents or not f.exists():
                missing.append(f"{p.name} -> {link}")
            count += 1
    require(not missing, "无效链接\n" + "\n".join(missing))
    return count


def main():
    parser = argparse.ArgumentParser(description="离线包生成和解压复验，全程不连接正式街区。")
    parser.add_argument("--output", type=Path, default=ROOT / "积木工厂-离线原型.zip")
    parser.add_argument("--quick", action="store_true", help="在解压副本运行快速回归")
    parser.add_argument("--python", default=sys.executable, help="回归所用 Python")
    opt = parser.parse_args()
    target = opt.output.absolute()
    require(target.suffix == ".zip" and not target.is_symlink(), "请指定 ZIP 文件")
    paths = collect()
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent, prefix=".brick-package-") as tmp:
        archive = Path(tmp) / "release.zip"
        with ZipFile(archive, "w", ZIP_DEFLATED, compresslevel=7) as z:
            for f in paths:
                z.write(f, str(PurePosixPath(TOP) / f.relative_to(ROOT).as_posix()))
        with ZipFile(archive) as z:
            require(z.testzip() is None and len(z.namelist()) == len(paths), "压缩校验失败")
            for name in COMMANDS:
                require((z.getinfo(TOP + "/" + name).external_attr >> 16) & stat.S_IXUSR, "无执行权限 " + name)
            z.extractall(tmp)
        copy = Path(tmp) / TOP
        print("文件", len(paths), "本地链接", references(copy), "字节", archive.stat().st_size, flush=True)
        args = ["node", "scripts/check-release.cjs", "--python", opt.python]
        if opt.quick:
            args.append("--quick")
        subprocess.run(args, cwd=copy, check=True)
        # Do not silently ship an obsolete copy if development continued.
        require(paths == collect(), "检查期间目录改变，请重新打包")
        with ZipFile(archive) as z:
            for f in paths:
                require(f.read_bytes() == z.read(TOP + "/" + f.relative_to(ROOT).as_posix()), "已改动 " + f.name)
        os.replace(archive, target)
        print("已更新", target.name, flush=True)


if __name__ == "__main__":
    main()
