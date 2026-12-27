"""Optional postflight. Requires pypdf. Checks printed Chinese and item IDs against the frozen CSV."""
from pathlib import Path
from collections import Counter
import csv
import unicodedata
from pypdf import PdfReader

root = Path(__file__).resolve().parents[1] / "docs" / "纸质样板"
def compact(s):
    # Chromium can map shared PingFang glyphs to CJK radical code points.
    aliases = str.maketrans("⻘⻩⻬⻚⻔⻓", "青黄齐页门长")
    return "".join(unicodedata.normalize("NFKC", s).translate(aliases).split())

def pages(suffix, expected):
    doc = PdfReader(next(root.glob("*" + suffix + ".pdf")))
    assert len(doc.pages) == expected
    results = []
    for i, page in enumerate(doc.pages):
        assert abs(float(page.mediabox.width) - 595.3) < 1
        assert abs(float(page.mediabox.height) - 841.9) < 1
        text = compact(page.extract_text())
        assert "7a0637c7" in text and f"{i+1:02}/{expected:02}" in text
        assert "桃桃的朱砂红花灯" in text
        results.append(text)
    return results

def rows(name):
    with (root / (name + ".csv")).open(encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))

manual, pick = pages("拼搭说明书",16), pages("备料与分袋",3)
bill, steps = rows("备料表"), rows("分步定位")
assert len(bill) == 40 and len(steps) == 99
assert sum(bool(r["官方抽核页"]) for r in bill) == 11
assert sum(int(r['qty']) for r in bill if r["官方抽核页"]) == 30
assert len(set(r["element_id"] for r in bill)) == 40
for i,r in enumerate(bill):
    row = r["code"] + r["颜色"] + r["类型"] + r["短边"] + "×" + r["长边"] + r["LDraw"] + r["element_id"]
    row += "".join(r[k] if r[k] != "0" else "–" for k in ["A灯座","B灯身","C灯盖"]) + r["qty"]
    for page in [manual[2+i//20], pick[i//20]]:
        assert compact(row) in page, (i, row)
tally = Counter(int(r["步骤"]) for r in steps)
for r in steps:
    num = int(r["步骤"])
    page = manual[4+(num-1)//2+(num >= 16 and num % 2 == 0)]
    row = r["步内序号"] + r["code"] + r["颜色"] + r["类型"] + r["起点"] + r["横"] + "×" + r["纵"]
    row += "桌面" if num == 1 else r["扣点"] + "/" + r["占格"]
    assert compact(row) in page, (num,row)
    y = int(r["底高_板"])
    assert f"底高{y}板{y*3.2:.1f}mm+{tally[num]}件" in page
    assert r["段"]+f"{num:02}{tally[num]}件" in pick[2]
print("PDF 复核通过，19 页 A4、两份 40 种备料表、99 个位置和扣点、23 步高度及袋签与图纸数据一致。")
