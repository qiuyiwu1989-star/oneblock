"""Read back the sample PDFs. Optional check with pypdf and Node."""
import json
import re
import subprocess
import unicodedata
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
SAMPLE = ROOT / "docs" / "滑行邮局纸卡"


def cleaned(text):
    # PingFang uses the same outlines for these radicals and characters.
    text = text.translate(str.maketrans("⻆⻋⻚⻛⻜⻦⻩", "角车页风飞鸟黄"))
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", text))


def read_pdf(name, count):
    pdf = PdfReader(SAMPLE / name)
    assert not pdf.is_encrypted and len(pdf.pages) == count
    assert "/OpenAction" not in pdf.trailer["/Root"]
    result = []
    for page in pdf.pages:
        box = page.mediabox
        assert abs(float(box.width) - 595) < 1 and abs(float(box.height) - 842) < 1
        text = cleaned(page.extract_text())
        assert not re.search(r"https?://|file:|blob:|/Users/|#street=", text)
        assert "/Annots" not in page
        result.append(text)
    return result


def check():
    snippet = "const {layout}=require('./scripts/postride-paper.cjs');process.stdout.write(JSON.stringify(layout().k))"
    kit = json.loads(subprocess.check_output(["node", "-e", snippet], cwd=ROOT))
    name = kit["name"]
    pages = read_pdf(name + "·棋盘任务卡与答案.pdf", 4 + len(kit["answers"]))
    play = read_pdf(name + "·先玩不看答案.pdf", 4)
    assert play == pages[:4]
    assert all(kit["revision"] in page for page in pages)
    assert all("逐停答案" not in p and "验信员手册" not in p for p in play)
    assert f'{kit["pieces"]}件·拼搭{kit["steps"]}步' in pages[0]
    assert f'实物棋盘{kit["field"]}件+小砌5件' in pages[0]
    letters = {"A": "红站", "B": "蓝站", "C": "绿站", "S": "回黄站"}
    where = kit["where"]
    count = 0
    for card in kit["cards"]:
        i = card["n"]
        card_no = f"{i + 1:02}"
        sheet = pages[1 + i // 6]
        label = card_no + card["title"]
        assert label in sheet
        stations = "".join(ch + letters[ch] + where[ch] for ch in card["order"])
        assert "黄S" + where["S"] + "出发" + stations in sheet
        assert f'最短{card["steps"]}步约战口令{card["code"]}{kit["revision"]}' in sheet
        assert card_no + card["order"] in pages[3]
        assert sum(p.count(card["code"]) for p in pages[1:]) == 1
        route = label + "→".join(card["order"]) + f'从{where["S"]}出发最短{card["steps"]}步'
        for move in card["moves"]:
            route += "↑→↓←"[move["d"]] + move["deliver"] + move["cell"]
            count += 1
        assert sum(p.count(route) for p in pages[4:]) == 1, route
    print(f"成品 PDF 已逐页回读。{len(play)} 页试玩内容一致，12 个口令与 {count} 步方向、停靠坐标及投递标记一致。")


if __name__ == "__main__":
    check()
