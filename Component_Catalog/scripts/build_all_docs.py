# -*- coding: utf-8 -*-
"""
Single Source of Truth Multi-Format Builder
Reads:
  d:/Aduino/Component_Catalog/data/components_catalog.json
  d:/Aduino/Component_Catalog/images/*.jpg
Generates:
  1. d:/Aduino/Component_Catalog/IoT_Component_Catalog.html  (Standalone offline HTML)
  2. d:/Aduino/Component_Catalog/IoT_Component_Catalog.pdf   (Printable A4 PDF via Chrome Headless)
  3. d:/Aduino/Component_Catalog/IoT_Component_Catalog.docx  (Formatted Word A4 document)
  4. d:/Aduino/Component_Catalog/IoT_Component_Catalog.md    (Markdown + ./images/)
  5. d:/Aduino/DTM67-342_IoMT_Kit/data/components_catalog_db.js + assets/components/*.jpg
"""
import base64
import html
import json
import os
import shutil
import subprocess
import sys

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Cm, Pt, RGBColor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG_PATH = os.path.join(ROOT, "data", "components_catalog.json")
IMG_DIR = os.path.join(ROOT, "images")
KIT_ROOT = os.path.join(os.path.dirname(ROOT), "DTM67-342_IoMT_Kit")
KIT_DB_PATH = os.path.join(KIT_ROOT, "data", "components_catalog_db.js")
KIT_IMG_DIR = os.path.join(KIT_ROOT, "assets", "components")

OUT_HTML = os.path.join(ROOT, "IoT_Component_Catalog.html")
OUT_PRINT_HTML = os.path.join(ROOT, "data", "_print_layout.html")
OUT_PDF = os.path.join(ROOT, "IoT_Component_Catalog.pdf")
OUT_DOCX = os.path.join(ROOT, "IoT_Component_Catalog.docx")
OUT_MD = os.path.join(ROOT, "IoT_Component_Catalog.md")

CHROME_PATHS = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]


def load_catalog():
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def img_to_data_uri(img_path):
    with open(img_path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"


def esc(s):
    return html.escape(str(s), quote=True)


# ---------------------------------------------------------------------------
# 1. MARKDOWN GENERATOR
# ---------------------------------------------------------------------------
def build_markdown(catalog):
    meta = catalog["meta"]
    cats = {c["id"]: c for c in catalog["categories"]}
    lines = [
        f"# {meta['title']}",
        "",
        f"> **{meta['subtitle']}**  ",
        f"> ชุดวิชา: `{meta['courseCode']}` | บอร์ดอ้างอิง: `{meta['targetBoard']}` | อุปกรณ์ทั้งหมด: **{meta['totalItems']} รายการ** (ยืนยันจากภาพ {meta['verifiedItems']} รายการ, รอตรวจยืนยันจากซองจริง {meta['unverifiedItems']} รายการ) | อัปเดต: {meta['updatedDate']}",
        "",
        "## สารบัญหมวดหมู่",
        "",
    ]
    for c in catalog["categories"]:
        count = sum(1 for i in catalog["items"] if i["categoryId"] == c["id"])
        lines.append(f"- **{c['label']}** ({count} รายการ)")

    lines += [
        "",
        "## ตารางสรุปอุปกรณ์ทั้งหมด",
        "",
        "| # | ชื่ออุปกรณ์ / รุ่น | หมวดหมู่ | ตำแหน่งในกล่อง | แรงดันไฟ | สถานะ |",
        "| :-: | :--- | :--- | :--- | :--- | :---: |",
    ]
    for it in catalog["items"]:
        st = "ยืนยันจากภาพ" if it["status"] == "verified" else "รอตรวจยืนยันจากซองจริง"
        lines.append(
            f"| {it['order']} | **{it['name']}** ({it['thaiName']}) | {cats[it['categoryId']]['shortLabel']} | {it['trayLocation']} | {it['voltage']} | {st} |"
        )

    for c in catalog["categories"]:
        cat_items = [i for i in catalog["items"] if i["categoryId"] == c["id"]]
        if not cat_items:
            continue
        lines += ["", "---", "", f"## {c['label']}", ""]
        for it in cat_items:
            badge = "" if it["status"] == "verified" else " — ⚠️ **[รอตรวจยืนยันจากซองจริง]**"
            lines += [
                f"### {it['order']}. {it['name']}{badge}",
                f"**ชื่อไทย:** {it['thaiName']}  ",
                f"**รุ่น/รหัส:** `{it['model']}` | **จำนวนโดยประมาณ:** {it['qtyApprox']} | **ตำแหน่ง:** {it['trayLocation']} | **แรงดันไฟ:** `{it['voltage']}`",
                "",
                f"![{it['name']}](./images/{it['imageFile']})",
                "",
                f"**คืออะไร:** {it['whatIsIt']}",
                "",
                "**ใช้ทำอะไร:**",
            ]
            for u in it["whatItDoes"]:
                lines.append(f"- {u}")
            lines.append("")
            lines.append("**ข้อควรระวังหลัก:**")
            for p in it["precautions"]:
                lines.append(f"- ⚠️ {p}")
            lines.append("")

    lines += [
        "---",
        "",
        "## ตารางอ่านแถบสีตัวต้านทานที่พบบ่อยในชุดนี้",
        "",
        "| ค่าความต้านทาน | แถบสี (4 แถบ ±5%) | การใช้งานหลักกับ NodeMCU ESP8266 |",
        "| :---: | :--- | :--- |",
        "| **220 Ω** | แดง – แดง – น้ำตาล – ทอง | จำกัดกระแสหลอด LED / 7-Segment |",
        "| **330 Ω** | ส้ม – ส้ม – น้ำตาล – ทอง | จำกัดกระแสหลอด LED (แนะนำสำหรับ GPIO 3.3V) |",
        "| **1 kΩ** | น้ำตาล – ดำ – แดง – ทอง | ตัวบนของวงจรแบ่งแรงดัน (Voltage Divider) เข้าขา A0 หรือ ECHO |",
        "| **10 kΩ** | น้ำตาล – ดำ – ส้ม – ทอง | ตัวล่างของวงจรแบ่งแรงดันคู่กับ LDR / Pull-up / Pull-down |",
        "",
    ]

    with open(OUT_MD, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"[OK] Markdown -> {OUT_MD}")


# ---------------------------------------------------------------------------
# 2. STANDALONE INTERACTIVE HTML + PRINT HTML + PDF
# ---------------------------------------------------------------------------
def build_html_and_pdf(catalog):
    meta = catalog["meta"]
    cats = {c["id"]: c for c in catalog["categories"]}
    data_uris = {}
    for it in catalog["items"]:
        p = os.path.join(IMG_DIR, it["imageFile"])
        data_uris[it["id"]] = img_to_data_uri(p)

    # --- A. Standalone Interactive HTML ---
    cat_buttons = ['<button class="chip is-active" data-cat="all">ทั้งหมด ({})</button>'.format(len(catalog["items"]))]
    for c in catalog["categories"]:
        cnt = sum(1 for i in catalog["items"] if i["categoryId"] == c["id"])
        cat_buttons.append(
            f'<button class="chip" data-cat="{esc(c["id"])}" style="--chip-accent:{esc(c["color"])}">{esc(c["shortLabel"])} ({cnt})</button>'
        )

    cards_html = []
    rows_html = []
    for it in catalog["items"]:
        c = cats[it["categoryId"]]
        is_unv = it["status"] != "verified"
        search_blob = " ".join([
            str(it["order"]), it["name"], it["thaiName"], it["model"],
            c["label"], it["trayLocation"], it["voltage"], it["whatIsIt"],
            " ".join(it["whatItDoes"]), " ".join(it["precautions"])
        ]).lower()

        status_badge = (
            '<span class="badge badge--warn">รอตรวจยืนยันจากซองจริง</span>'
            if is_unv
            else '<span class="badge badge--ok">ยืนยันจากภาพ</span>'
        )
        uses_li = "".join(f"<li>{esc(u)}</li>" for u in it["whatItDoes"])
        prec_li = "".join(f"<li>{esc(p)}</li>" for p in it["precautions"])
        uri = data_uris[it["id"]]

        cards_html.append(f"""
        <article class="card{' card--warn' if is_unv else ''}" data-cat="{esc(it['categoryId'])}" data-status="{esc(it['status'])}" data-search="{esc(search_blob)}">
          <div class="card-accent" style="background:{esc(c['color'])}"></div>
          <div class="card-top">
            <span class="item-num">#{it['order']:02d}</span>
            <span class="cat-pill" style="color:{esc(c['color'])};border-color:{esc(c['color'])}33;background:{esc(c['color'])}12">{esc(c['shortLabel'])}</span>
            {status_badge}
          </div>
          <div class="card-img-wrap" data-zoom-title="{esc(it['name'])}" data-zoom-sub="{esc(it['thaiName'])} · {esc(it['model'])}">
            <img src="{uri}" alt="{esc(it['name'])}" loading="lazy">
            <span class="zoom-hint">คลิกขยาย</span>
          </div>
          <div class="card-body">
            <h3 class="card-title">{esc(it['name'])}</h3>
            <div class="card-thai">{esc(it['thaiName'])}</div>
            <div class="meta-grid">
              <div><span class="mk">รุ่น/รหัส</span><span class="mv mono">{esc(it['model'])}</span></div>
              <div><span class="mk">จำนวน</span><span class="mv">{esc(it['qtyApprox'])}</span></div>
              <div><span class="mk">ตำแหน่งในกล่อง</span><span class="mv">{esc(it['trayLocation'])}</span></div>
              <div><span class="mk">แรงดันไฟ</span><span class="mv">{esc(it['voltage'])}</span></div>
            </div>
            <div class="sec">
              <div class="sec-h">คืออะไร</div>
              <p class="sec-p">{esc(it['whatIsIt'])}</p>
            </div>
            <div class="sec">
              <div class="sec-h">ใช้ทำอะไร</div>
              <ul class="sec-ul">{uses_li}</ul>
            </div>
            <div class="sec sec--warn">
              <div class="sec-h">ข้อควรระวังหลัก</div>
              <ul class="sec-ul">{prec_li}</ul>
            </div>
          </div>
        </article>
        """)

        rows_html.append(f"""
        <tr data-cat="{esc(it['categoryId'])}" data-status="{esc(it['status'])}" data-search="{esc(search_blob)}">
          <td class="td-num">#{it['order']:02d}</td>
          <td class="td-img"><img src="{uri}" alt="{esc(it['name'])}"></td>
          <td>
            <div class="t-name">{esc(it['name'])}</div>
            <div class="t-thai">{esc(it['thaiName'])}</div>
            <div class="t-meta">{esc(it['model'])} &middot; {esc(it['voltage'])} &middot; {esc(it['trayLocation'])}</div>
            {status_badge}
          </td>
          <td><div class="t-desc">{esc(it['whatIsIt'])}</div></td>
          <td><ul class="t-ul">{uses_li}</ul></td>
          <td><ul class="t-ul t-warn">{prec_li}</ul></td>
        </tr>
        """)

    standalone_html = f"""<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{esc(meta['title'])} — {esc(meta['courseCode'])}</title>
  <style>
    :root {{
      --bg: #f8fafc;
      --surface: #ffffff;
      --ink: #0f172a;
      --muted: #475569;
      --line: #e2e8f0;
      --primary: #0369a1;
      --warn-bg: #fffbeb;
      --warn-bd: #f59e0b;
      --warn-ink: #92400e;
      --ok-bg: #ecfdf5;
      --ok-ink: #047857;
      --radius: 12px;
      --font: 'Google Sans', 'Leelawadee UI', 'Tahoma', 'Segoe UI', system-ui, sans-serif;
      --mono: 'Google Sans', 'Leelawadee UI', 'Tahoma', 'Segoe UI', system-ui, sans-serif;
    }}
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0;
      font-family: var(--font);
      color: var(--ink);
      background: var(--bg);
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }}
    .wrap {{ max-width: 1280px; margin: 0 auto; padding: 24px 20px 64px; }}
    .hero {{
      background: linear-gradient(135deg, #0c4a6e 0%, #0369a1 60%, #0d9488 100%);
      color: #ffffff;
      border-radius: 16px;
      padding: 28px 30px;
      margin-bottom: 20px;
      box-shadow: 0 10px 28px rgba(12, 74, 110, 0.16);
    }}
    .hero-top {{ display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 16px; }}
    .hero-eyebrow {{
      display: inline-block;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      background: rgba(255,255,255,0.16);
      padding: 4px 10px;
      border-radius: 999px;
      margin-bottom: 10px;
    }}
    .hero h1 {{ margin: 0 0 6px; font-size: 26px; line-height: 1.25; }}
    .hero p {{ margin: 0; color: rgba(255,255,255,0.9); font-size: 14.5px; max-width: 780px; }}
    .hero-actions {{ display: flex; gap: 8px; flex-wrap: wrap; }}
    .btn {{
      appearance: none; border: 1px solid rgba(255,255,255,0.3); background: rgba(255,255,255,0.14);
      color: #fff; font-family: var(--font); font-size: 13.5px; font-weight: 600;
      padding: 8px 14px; border-radius: 9px; cursor: pointer; transition: 0.15s;
    }}
    .btn:hover {{ background: rgba(255,255,255,0.25); }}
    .btn--solid {{ background: #ffffff; color: #0c4a6e; border-color: #ffffff; }}
    .btn--solid:hover {{ background: #f0f9ff; }}
    .stats {{
      display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 10px; margin-top: 18px;
    }}
    .stat {{
      background: rgba(255,255,255,0.13); border: 1px solid rgba(255,255,255,0.18);
      border-radius: 10px; padding: 10px 14px;
    }}
    .stat-v {{ font-size: 20px; font-weight: 700; line-height: 1.2; }}
    .stat-l {{ font-size: 12px; color: rgba(255,255,255,0.85); }}

    .toolbar {{
      background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius);
      padding: 14px 16px; margin-bottom: 18px; position: sticky; top: 10px; z-index: 20;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
    }}
    .toolbar-row {{ display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; }}
    .search-box {{
      flex: 1 1 280px; display: flex; align-items: center; gap: 8px;
      border: 1px solid #cbd5e1; border-radius: 9px; padding: 7px 12px; background: #f8fafc;
    }}
    .search-box input {{
      border: 0; background: transparent; width: 100%; font-family: var(--font);
      font-size: 14px; color: var(--ink); outline: none;
    }}
    .view-toggle {{ display: flex; gap: 6px; align-items: center; }}
    .seg-btn {{
      border: 1px solid #cbd5e1; background: #fff; color: var(--muted);
      font-family: var(--font); font-size: 13px; font-weight: 600;
      padding: 7px 12px; border-radius: 8px; cursor: pointer;
    }}
    .seg-btn.is-active {{ background: var(--primary); color: #fff; border-color: var(--primary); }}
    .chips {{ display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }}
    .chip {{
      border: 1px solid #cbd5e1; background: #fff; color: #334155;
      font-family: var(--font); font-size: 12.5px; font-weight: 600;
      padding: 5px 11px; border-radius: 999px; cursor: pointer; transition: 0.15s;
    }}
    .chip:hover {{ border-color: var(--primary); color: var(--primary); }}
    .chip.is-active {{ background: var(--chip-accent, var(--primary)); border-color: var(--chip-accent, var(--primary)); color: #fff; }}
    .result-bar {{ font-size: 13px; color: var(--muted); margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; }}

    .grid {{
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
      gap: 16px;
    }}
    .card {{
      background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius);
      overflow: hidden; display: flex; flex-direction: column; position: relative;
      box-shadow: 0 2px 8px rgba(15,23,42,0.03); transition: transform 0.15s, box-shadow 0.15s;
    }}
    .card:hover {{ transform: translateY(-2px); box-shadow: 0 8px 22px rgba(15,23,42,0.08); }}
    .card--warn {{ border-color: #f59e0b88; }}
    .card-accent {{ height: 4px; width: 100%; }}
    .card-top {{ display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 12px 14px 8px; }}
    .item-num {{ font-family: var(--mono); font-weight: 700; font-size: 12.5px; color: #334155; background: #f1f5f9; padding: 2px 7px; border-radius: 6px; }}
    .cat-pill {{ font-size: 11.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; border: 1px solid; }}
    .badge {{ margin-left: auto; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }}
    .badge--ok {{ background: var(--ok-bg); color: var(--ok-ink); }}
    .badge--warn {{ background: var(--warn-bg); color: var(--warn-ink); border: 1px solid #fcd34d; }}

    .card-img-wrap {{
      position: relative; background: #ffffff; border-top: 1px solid #f1f5f9; border-bottom: 1px solid #f1f5f9;
      padding: 10px; display: flex; align-items: center; justify-content: center; height: 210px; cursor: zoom-in;
    }}
    .card-img-wrap img {{ max-width: 100%; max-height: 190px; object-fit: contain; }}
    .zoom-hint {{
      position: absolute; right: 10px; bottom: 8px; font-size: 11px; color: #64748b;
      background: rgba(248,250,252,0.92); border: 1px solid #e2e8f0; border-radius: 6px; padding: 2px 7px;
      opacity: 0; transition: 0.15s;
    }}
    .card-img-wrap:hover .zoom-hint {{ opacity: 1; }}

    .card-body {{ padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 10px; flex: 1; }}
    .card-title {{ margin: 0; font-size: 16.5px; line-height: 1.3; color: #0f172a; }}
    .card-thai {{ font-size: 13.5px; color: #0369a1; font-weight: 600; margin-top: -6px; }}
    .meta-grid {{
      display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px;
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; font-size: 12px;
    }}
    .mk {{ display: block; color: #64748b; font-size: 11px; }}
    .mv {{ font-weight: 600; color: #1e293b; }}
    .mono {{ font-family: var(--mono); }}

    .sec-h {{ font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #334155; margin-bottom: 4px; }}
    .sec-p {{ margin: 0; font-size: 13.5px; color: #334155; }}
    .sec-ul {{ margin: 0; padding-left: 18px; font-size: 13px; color: #334155; }}
    .sec-ul li {{ margin-bottom: 3px; }}
    .sec--warn {{
      background: var(--warn-bg); border-left: 3.5px solid var(--warn-bd);
      border-radius: 6px; padding: 8px 10px; margin-top: auto;
    }}
    .sec--warn .sec-h {{ color: var(--warn-ink); }}
    .sec--warn .sec-ul {{ color: #78350f; }}

    .table-wrap {{ display: none; background: #fff; border: 1px solid var(--line); border-radius: var(--radius); overflow-x: auto; }}
    table {{ width: 100%; border-collapse: collapse; font-size: 13px; }}
    th {{ background: #f1f5f9; color: #0f172a; text-align: left; padding: 10px 12px; border-bottom: 2px solid #cbd5e1; font-weight: 700; }}
    td {{ padding: 10px 12px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }}
    .td-num {{ font-family: var(--mono); font-weight: 700; color: #475569; white-space: nowrap; }}
    .td-img img {{ width: 92px; height: 69px; object-fit: contain; background: #fff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 2px; }}
    .t-name {{ font-weight: 700; color: #0f172a; }}
    .t-thai {{ color: #0369a1; font-size: 12.5px; font-weight: 600; }}
    .t-meta {{ color: #64748b; font-size: 11.5px; margin: 3px 0 5px; }}
    .t-ul {{ margin: 0; padding-left: 16px; }}
    .t-warn {{ color: #92400e; }}

    .resistor-box {{
      margin-top: 28px; background: #fff; border: 1px solid var(--line); border-radius: var(--radius); padding: 18px 20px;
    }}
    .resistor-box h2 {{ margin: 0 0 10px; font-size: 18px; color: #0f172a; }}
    .band-row {{ display: inline-flex; gap: 4px; align-items: center; vertical-align: middle; margin-right: 6px; }}
    .band {{ width: 14px; height: 14px; border-radius: 3px; border: 1px solid rgba(0,0,0,0.2); display: inline-block; }}

    .lightbox {{
      position: fixed; inset: 0; background: rgba(15,23,42,0.75); display: none;
      align-items: center; justify-content: center; z-index: 100; padding: 20px;
    }}
    .lightbox.is-open {{ display: flex; }}
    .lb-box {{ background: #fff; border-radius: 14px; max-width: 720px; width: 100%; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,0.35); }}
    .lb-head {{ display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-bottom: 1px solid #e2e8f0; }}
    .lb-title {{ font-weight: 700; font-size: 15px; }}
    .lb-sub {{ font-size: 12.5px; color: #64748b; }}
    .lb-close {{ border: 0; background: #f1f5f9; border-radius: 8px; padding: 6px 12px; cursor: pointer; font-weight: 700; }}
    .lb-body {{ padding: 16px; text-align: center; background: #fff; }}
    .lb-body img {{ max-width: 100%; max-height: 68vh; object-fit: contain; }}

    .is-hidden {{ display: none !important; }}
    .empty {{ text-align: center; padding: 48px 20px; color: #64748b; background: #fff; border: 1px dashed #cbd5e1; border-radius: var(--radius); display: none; }}

    @media print {{
      body {{ background: #fff; }}
      .wrap {{ max-width: 100%; padding: 0; }}
      .toolbar, .hero-actions, .zoom-hint, .lightbox {{ display: none !important; }}
      .hero {{ box-shadow: none; padding: 14px 18px; margin-bottom: 12px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
      .grid {{ grid-template-columns: 1fr 1fr; gap: 10px; }}
      .card {{ break-inside: avoid; page-break-inside: avoid; box-shadow: none; }}
      .card-img-wrap {{ height: 140px; }}
      .card-img-wrap img {{ max-height: 128px; }}
      .sec--warn, .badge, .cat-pill, .card-accent {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
    }}
  </style>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Google+Sans:ital,wght@0,400..700;1,400..700&display=swap" rel="stylesheet">
</head>
<body>
  <div class="wrap">
    <header class="hero">
      <div class="hero-top">
        <div>
          <span class="hero-eyebrow">{esc(meta['courseCode'])} &middot; {esc(meta['targetBoard'])}</span>
          <h1>{esc(meta['title'])}</h1>
          <p>{esc(meta['subtitle'])}</p>
        </div>
        <div class="hero-actions">
          <button class="btn btn--solid" onclick="window.print()">พิมพ์ / บันทึก PDF (A4)</button>
        </div>
      </div>
      <div class="stats">
        <div class="stat"><div class="stat-v">{meta['totalItems']} รายการ</div><div class="stat-l">อุปกรณ์ทั้งหมดในชุด</div></div>
        <div class="stat"><div class="stat-v">{meta['verifiedItems']} รายการ</div><div class="stat-l">ยืนยันรุ่นชัดจากภาพ</div></div>
        <div class="stat"><div class="stat-v">{meta['unverifiedItems']} รายการ</div><div class="stat-l">รอตรวจยืนยันจากซองจริง</div></div>
        <div class="stat"><div class="stat-v">{len(catalog['categories'])} หมวดหมู่</div><div class="stat-l">จัดกลุ่มตามหน้าที่ใช้งาน</div></div>
      </div>
    </header>

    <section class="toolbar">
      <div class="toolbar-row">
        <div class="search-box">
          <span>🔍</span>
          <input id="q" type="text" placeholder="ค้นหาชื่ออุปกรณ์ รุ่น หน้าที่ หรือข้อควรระวัง เช่น MAX30102, 3.3V, RFID, Buzzer..." autocomplete="off">
        </div>
        <div class="view-toggle">
          <button id="btn-unverified" class="seg-btn" title="แสดงเฉพาะรายการรอตรวจยืนยันจากซองจริง">เฉพาะรอตรวจ (2)</button>
          <button id="btn-card" class="seg-btn is-active">มุมมองการ์ด</button>
          <button id="btn-table" class="seg-btn">มุมมองตาราง</button>
        </div>
      </div>
      <div class="chips" id="cat-chips">
        {"".join(cat_buttons)}
      </div>
    </section>

    <div class="result-bar">
      <span id="count-text">แสดงทั้งหมด {len(catalog['items'])} จาก {len(catalog['items'])} รายการ</span>
      <span>คลิกที่รูปอุปกรณ์เพื่อขยายดูชัดๆ</span>
    </div>

    <div id="empty-box" class="empty">ไม่พบอุปกรณ์ที่ตรงกับคำค้นหา กรุณาลองคำอื่นหรือเลือกหมวด "ทั้งหมด"</div>

    <section id="cards-grid" class="grid">
      {"".join(cards_html)}
    </section>

    <section id="table-wrap" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>ภาพสินค้า</th>
            <th style="min-width:210px">ชื่ออุปกรณ์ / รุ่น</th>
            <th style="min-width:230px">คืออะไร</th>
            <th style="min-width:220px">ใช้ทำอะไร</th>
            <th style="min-width:210px">ข้อควรระวังหลัก</th>
          </tr>
        </thead>
        <tbody id="table-body">
          {"".join(rows_html)}
        </tbody>
      </table>
    </section>

    <section class="resistor-box">
      <h2>ตารางอ่านแถบสีตัวต้านทานที่พบบ่อยในชุด (Quick Reference)</h2>
      <table>
        <thead>
          <tr><th>ค่าความต้านทาน</th><th>แถบสี (4 แถบ ±5%)</th><th>การใช้งานหลักกับ NodeMCU ESP8266</th></tr>
        </thead>
        <tbody>
          <tr>
            <td class="mono"><strong>220 Ω</strong></td>
            <td><span class="band-row"><i class="band" style="background:#dc2626"></i><i class="band" style="background:#dc2626"></i><i class="band" style="background:#92400e"></i><i class="band" style="background:#eab308"></i></span> แดง – แดง – น้ำตาล – ทอง</td>
            <td>จำกัดกระแสหลอด LED และจอ 7-Segment</td>
          </tr>
          <tr>
            <td class="mono"><strong>330 Ω</strong></td>
            <td><span class="band-row"><i class="band" style="background:#ea580c"></i><i class="band" style="background:#ea580c"></i><i class="band" style="background:#92400e"></i><i class="band" style="background:#eab308"></i></span> ส้ม – ส้ม – น้ำตาล – ทอง</td>
            <td>จำกัดกระแส LED มาตรฐานสำหรับ GPIO 3.3V (ปลอดภัย ~5–6 mA)</td>
          </tr>
          <tr>
            <td class="mono"><strong>1 kΩ</strong></td>
            <td><span class="band-row"><i class="band" style="background:#92400e"></i><i class="band" style="background:#171717"></i><i class="band" style="background:#dc2626"></i><i class="band" style="background:#eab308"></i></span> น้ำตาล – ดำ – แดง – ทอง</td>
            <td>R1 ตัวบนวงจรแบ่งแรงดัน (Voltage Divider) ลดไฟก่อนเข้าขา A0 / ECHO</td>
          </tr>
          <tr>
            <td class="mono"><strong>10 kΩ</strong></td>
            <td><span class="band-row"><i class="band" style="background:#92400e"></i><i class="band" style="background:#171717"></i><i class="band" style="background:#ea580c"></i><i class="band" style="background:#eab308"></i></span> น้ำตาล – ดำ – ส้ม – ทอง</td>
            <td>R2 ตัวล่างวงจรแบ่งแรงดันคู่กับ LDR / Pull-up / Pull-down สวิตช์</td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>

  <div id="lightbox" class="lightbox" role="dialog" aria-modal="true">
    <div class="lb-box">
      <div class="lb-head">
        <div>
          <div id="lb-title" class="lb-title"></div>
          <div id="lb-sub" class="lb-sub"></div>
        </div>
        <button id="lb-close" class="lb-close">ปิด (Esc)</button>
      </div>
      <div class="lb-body"><img id="lb-img" src="" alt=""></div>
    </div>
  </div>

  <script>
    (function () {{
      let activeCat = 'all';
      let onlyUnverified = false;
      const qInput = document.getElementById('q');
      const cards = Array.from(document.querySelectorAll('#cards-grid .card'));
      const rows = Array.from(document.querySelectorAll('#table-body tr'));
      const countText = document.getElementById('count-text');
      const emptyBox = document.getElementById('empty-box');
      const cardsGrid = document.getElementById('cards-grid');
      const tableWrap = document.getElementById('table-wrap');
      const btnCard = document.getElementById('btn-card');
      const btnTable = document.getElementById('btn-table');
      const btnUnv = document.getElementById('btn-unverified');

      function applyFilter() {{
        const q = (qInput.value || '').trim().toLowerCase();
        let shown = 0;
        cards.forEach((el, idx) => {{
          const matchCat = activeCat === 'all' || el.dataset.cat === activeCat;
          const matchSt = !onlyUnverified || el.dataset.status !== 'verified';
          const matchQ = !q || el.dataset.search.indexOf(q) !== -1;
          const ok = matchCat && matchSt && matchQ;
          el.classList.toggle('is-hidden', !ok);
          if (rows[idx]) rows[idx].classList.toggle('is-hidden', !ok);
          if (ok) shown++;
        }});
        countText.textContent = 'แสดง ' + shown + ' จาก ' + cards.length + ' รายการ';
        emptyBox.style.display = shown === 0 ? 'block' : 'none';
      }}

      qInput.addEventListener('input', applyFilter);
      document.querySelectorAll('#cat-chips .chip').forEach(btn => {{
        btn.addEventListener('click', () => {{
          document.querySelectorAll('#cat-chips .chip').forEach(b => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          activeCat = btn.dataset.cat;
          applyFilter();
        }});
      }});
      btnUnv.addEventListener('click', () => {{
        onlyUnverified = !onlyUnverified;
        btnUnv.classList.toggle('is-active', onlyUnverified);
        applyFilter();
      }});
      btnCard.addEventListener('click', () => {{
        cardsGrid.style.display = 'grid';
        tableWrap.style.display = 'none';
        btnCard.classList.add('is-active');
        btnTable.classList.remove('is-active');
      }});
      btnTable.addEventListener('click', () => {{
        cardsGrid.style.display = 'none';
        tableWrap.style.display = 'block';
        btnTable.classList.add('is-active');
        btnCard.classList.remove('is-active');
      }});

      const lb = document.getElementById('lightbox');
      const lbImg = document.getElementById('lb-img');
      const lbTitle = document.getElementById('lb-title');
      const lbSub = document.getElementById('lb-sub');
      document.querySelectorAll('.card-img-wrap').forEach(w => {{
        w.addEventListener('click', () => {{
          lbImg.src = w.querySelector('img').src;
          lbTitle.textContent = w.dataset.zoomTitle;
          lbSub.textContent = w.dataset.zoomSub;
          lb.classList.add('is-open');
        }});
      }});
      function closeLb() {{ lb.classList.remove('is-open'); }}
      document.getElementById('lb-close').addEventListener('click', closeLb);
      lb.addEventListener('click', e => {{ if (e.target === lb) closeLb(); }});
      document.addEventListener('keydown', e => {{ if (e.key === 'Escape') closeLb(); }});
    }})();
  </script>
</body>
</html>
"""
    with open(OUT_HTML, "w", encoding="utf-8") as f:
        f.write(standalone_html)
    print(f"[OK] Standalone HTML -> {OUT_HTML} ({os.path.getsize(OUT_HTML)//1024} KB)")

    # --- B. Print-Dedicated HTML for A4 PDF ---
    summary_rows = []
    for it in catalog["items"]:
        c = cats[it["categoryId"]]
        st = "ยืนยัน" if it["status"] == "verified" else "รอตรวจซอง"
        summary_rows.append(
            f"<tr><td class='c'>#{it['order']:02d}</td><td><b>{esc(it['name'])}</b><br><span class='sm'>{esc(it['thaiName'])}</span></td>"
            f"<td>{esc(c['shortLabel'])}</td><td>{esc(it['trayLocation'])}</td><td class='c'>{st}</td></tr>"
        )

    cat_sections = []
    for c in catalog["categories"]:
        c_items = [i for i in catalog["items"] if i["categoryId"] == c["id"]]
        if not c_items:
            continue
        p_cards = []
        for it in c_items:
            is_unv = it["status"] != "verified"
            uri = data_uris[it["id"]]
            uses_li = "".join(f"<li>{esc(u)}</li>" for u in it["whatItDoes"])
            prec_li = "".join(f"<li>{esc(p)}</li>" for p in it["precautions"])
            badge = '<span class="p-badge p-warn">รอตรวจยืนยันจากซองจริง</span>' if is_unv else '<span class="p-badge p-ok">ยืนยันจากภาพ</span>'
            p_cards.append(f"""
            <div class="p-card{' p-card-warn' if is_unv else ''}">
              <div class="p-card-bar" style="background:{esc(c['color'])}"></div>
              <div class="p-card-inner">
                <div class="p-left">
                  <div class="p-img"><img src="{uri}" alt="{esc(it['name'])}"></div>
                  <div class="p-kv"><span>รุ่น:</span> <b>{esc(it['model'])}</b></div>
                  <div class="p-kv"><span>จำนวน:</span> {esc(it['qtyApprox'])}</div>
                  <div class="p-kv"><span>ตำแหน่ง:</span> {esc(it['trayLocation'])}</div>
                  <div class="p-kv"><span>แรงดัน:</span> {esc(it['voltage'])}</div>
                </div>
                <div class="p-right">
                  <div class="p-head">
                    <span class="p-num">#{it['order']:02d}</span>
                    {badge}
                  </div>
                  <div class="p-title">{esc(it['name'])}</div>
                  <div class="p-thai">{esc(it['thaiName'])}</div>
                  <div class="p-sec"><b>คืออะไร:</b> {esc(it['whatIsIt'])}</div>
                  <div class="p-sec"><b>ใช้ทำอะไร:</b><ul>{uses_li}</ul></div>
                  <div class="p-alert"><b>ข้อควรระวังหลัก:</b><ul>{prec_li}</ul></div>
                </div>
              </div>
            </div>
            """)
        cat_sections.append(f"""
        <section class="p-cat">
          <div class="p-cat-head" style="border-left-color:{esc(c['color'])}">
            <h2>{esc(c['label'])}</h2>
            <span>{len(c_items)} รายการ</span>
          </div>
          {"".join(p_cards)}
        </section>
        """)

    print_html = f"""<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <title>{esc(meta['title'])}</title>
  <style>
    @page {{ size: A4 portrait; margin: 11mm 11mm 12mm 11mm; }}
    * {{ box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }}
    body {{
      margin: 0; font-family: "Google Sans", "Leelawadee UI", "Tahoma", sans-serif;
      color: #0f172a; font-size: 9.5pt; line-height: 1.42; background: #fff;
    }}
    .cover {{
      background: linear-gradient(135deg, #0c4a6e, #0369a1 65%, #0d9488);
      color: #fff; border-radius: 10px; padding: 16px 20px; margin-bottom: 12px;
    }}
    .cover .eyebrow {{ font-size: 8.5pt; font-weight: 700; opacity: 0.9; text-transform: uppercase; letter-spacing: 0.05em; }}
    .cover h1 {{ margin: 4px 0 4px; font-size: 16pt; line-height: 1.25; }}
    .cover p {{ margin: 0; font-size: 9.5pt; opacity: 0.92; }}
    .cover-meta {{ display: flex; gap: 12px; margin-top: 10px; font-size: 8.5pt; }}
    .cover-meta span {{ background: rgba(255,255,255,0.16); padding: 3px 9px; border-radius: 999px; font-weight: 600; }}

    h3.idx-title {{ margin: 8px 0 6px; font-size: 11pt; color: #0c4a6e; }}
    table.idx {{ width: 100%; border-collapse: collapse; font-size: 7.8pt; margin-bottom: 12px; }}
    table.idx th {{ background: #e2e8f0; color: #0f172a; padding: 4px 6px; text-align: left; border: 1px solid #cbd5e1; }}
    table.idx td {{ padding: 3px 6px; border: 1px solid #e2e8f0; vertical-align: top; }}
    table.idx td.c {{ text-align: center; white-space: nowrap; font-weight: 700; }}
    .sm {{ color: #475569; font-size: 7.2pt; }}

    .page-break {{ page-break-before: always; break-before: page; }}
    .p-cat {{ margin-bottom: 12px; }}
    .p-cat-head {{
      display: flex; justify-content: space-between; align-items: center;
      background: #f1f5f9; border-left: 4px solid #0369a1; border-radius: 5px;
      padding: 6px 10px; margin: 10px 0 8px; break-after: avoid; page-break-after: avoid;
    }}
    .p-cat-head h2 {{ margin: 0; font-size: 11.5pt; color: #0f172a; }}
    .p-cat-head span {{ font-size: 8.5pt; color: #475569; font-weight: 700; }}

    .p-card {{
      border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; margin-bottom: 9px;
      break-inside: avoid; page-break-inside: avoid; background: #fff;
    }}
    .p-card-warn {{ border-color: #f59e0b; }}
    .p-card-bar {{ height: 3px; width: 100%; }}
    .p-card-inner {{ display: flex; gap: 12px; padding: 9px 11px; }}
    .p-left {{ width: 46mm; flex-shrink: 0; }}
    .p-img {{
      width: 46mm; height: 34mm; border: 1px solid #e2e8f0; border-radius: 6px;
      display: flex; align-items: center; justify-content: center; background: #fff; margin-bottom: 5px; padding: 3px;
    }}
    .p-img img {{ max-width: 100%; max-height: 100%; object-fit: contain; }}
    .p-kv {{ font-size: 7.5pt; color: #334155; margin-bottom: 2px; line-height: 1.3; }}
    .p-kv span {{ color: #64748b; }}

    .p-right {{ flex: 1; min-width: 0; }}
    .p-head {{ display: flex; align-items: center; gap: 6px; margin-bottom: 2px; }}
    .p-num {{ font-family: 'Google Sans', 'Leelawadee UI', 'Tahoma', 'Segoe UI', system-ui, sans-serif; font-weight: 700; font-size: 8.5pt; background: #f1f5f9; padding: 1px 6px; border-radius: 4px; }}
    .p-badge {{ font-size: 7.5pt; font-weight: 700; padding: 1px 7px; border-radius: 999px; }}
    .p-ok {{ background: #ecfdf5; color: #047857; }}
    .p-warn {{ background: #fef3c7; color: #92400e; border: 1px solid #f59e0b; }}
    .p-title {{ font-size: 11pt; font-weight: 700; color: #0f172a; line-height: 1.25; }}
    .p-thai {{ font-size: 9pt; font-weight: 700; color: #0369a1; margin-bottom: 4px; }}
    .p-sec {{ font-size: 8.6pt; color: #1e293b; margin-bottom: 4px; }}
    .p-sec ul, .p-alert ul {{ margin: 2px 0 0; padding-left: 14px; }}
    .p-sec li, .p-alert li {{ margin-bottom: 1.5px; }}
    .p-alert {{
      background: #fffbeb; border-left: 3px solid #f59e0b; border-radius: 4px;
      padding: 4px 7px; font-size: 8.2pt; color: #78350f; margin-top: 4px;
    }}

    .res-footer {{
      border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; margin-top: 10px;
      break-inside: avoid; page-break-inside: avoid;
    }}
    .res-footer h3 {{ margin: 0 0 6px; font-size: 10.5pt; color: #0c4a6e; }}
  </style>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Google+Sans:ital,wght@0,400..700;1,400..700&display=swap" rel="stylesheet">
</head>
<body>
  <div class="cover">
    <div class="eyebrow">{esc(meta['courseCode'])} &middot; {esc(meta['targetBoard'])}</div>
    <h1>{esc(meta['title'])}</h1>
    <p>{esc(meta['subtitle'])}</p>
    <div class="cover-meta">
      <span>รวม {meta['totalItems']} รายการ</span>
      <span>ยืนยันจากภาพ {meta['verifiedItems']} รายการ</span>
      <span>รอตรวจยืนยันจากซองจริง {meta['unverifiedItems']} รายการ</span>
      <span>อัปเดต {meta['updatedDate']}</span>
    </div>
  </div>

  <h3 class="idx-title">สารบัญสรุปรายการอุปกรณ์ทั้งหมดในกล่อง ({meta['totalItems']} รายการ)</h3>
  <table class="idx">
    <thead>
      <tr><th style="width:8%">#</th><th style="width:44%">ชื่ออุปกรณ์</th><th style="width:18%">หมวดหมู่</th><th style="width:20%">ตำแหน่งในภาพ</th><th style="width:10%">สถานะ</th></tr>
    </thead>
    <tbody>
      {"".join(summary_rows)}
    </tbody>
  </table>

  <div class="page-break"></div>
  {"".join(cat_sections)}

  <div class="res-footer">
    <h3>ตารางอ่านแถบสีตัวต้านทานที่พบบ่อยในชุด (Quick Reference)</h3>
    <table class="idx" style="margin-bottom:0">
      <thead><tr><th>ค่าความต้านทาน</th><th>แถบสี (4 แถบ ±5%)</th><th>การใช้งานหลักกับ NodeMCU ESP8266</th></tr></thead>
      <tbody>
        <tr><td class="c">220 Ω</td><td>แดง – แดง – น้ำตาล – ทอง</td><td>จำกัดกระแสหลอด LED / 7-Segment</td></tr>
        <tr><td class="c">330 Ω</td><td>ส้ม – ส้ม – น้ำตาล – ทอง</td><td>จำกัดกระแส LED มาตรฐานสำหรับ GPIO 3.3V</td></tr>
        <tr><td class="c">1 kΩ</td><td>น้ำตาล – ดำ – แดง – ทอง</td><td>R1 ตัวบนวงจรแบ่งแรงดัน (Voltage Divider) เข้าขา A0 / ECHO</td></tr>
        <tr><td class="c">10 kΩ</td><td>น้ำตาล – ดำ – ส้ม – ทอง</td><td>R2 ตัวล่างวงจรแบ่งแรงดันคู่กับ LDR / Pull-up / Pull-down</td></tr>
      </tbody>
    </table>
  </div>
</body>
</html>
"""
    with open(OUT_PRINT_HTML, "w", encoding="utf-8") as f:
        f.write(print_html)

    chrome = next((p for p in CHROME_PATHS if os.path.exists(p)), None)
    if not chrome:
        raise RuntimeError("No Chrome/Edge browser found for PDF generation")

    file_url = "file:///" + OUT_PRINT_HTML.replace("\\", "/")
    cmd = [
        chrome,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--no-pdf-header-footer",
        f"--print-to-pdf={OUT_PDF}",
        file_url,
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    if res.returncode != 0 or not os.path.exists(OUT_PDF):
        raise RuntimeError(f"PDF export failed: {res.stderr}")
    print(f"[OK] Printable A4 PDF -> {OUT_PDF} ({os.path.getsize(OUT_PDF)//1024} KB)")


# ---------------------------------------------------------------------------
# 3. WORD (.docx) GENERATOR
# ---------------------------------------------------------------------------
def set_cell_shading(cell, hex_color):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    cell._tc.get_or_add_tcPr().append(shading)


def set_cell_margins(cell, top=80, bottom=80, left=110, right=110):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for m, val in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        node = OxmlElement(f"w:{m}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def set_table_borders(table, color="CBD5E1", sz="6"):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
        f'<w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
        f"</w:tblBorders>"
    )
    tblPr.append(borders)


def prevent_row_split(row):
    trPr = row._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:cantSplit"))


def set_run_font(run, name="Leelawadee UI", size_pt=10, bold=False, color_rgb=None):
    run.font.name = name
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    rFonts.set(qn("w:ascii"), name)
    rFonts.set(qn("w:hAnsi"), name)
    rFonts.set(qn("w:cs"), name)
    run.font.size = Pt(size_pt)
    run.bold = bold
    if color_rgb:
        run.font.color.rgb = RGBColor(*color_rgb)


def build_docx(catalog):
    meta = catalog["meta"]
    cats = {c["id"]: c for c in catalog["categories"]}
    doc = Document()

    # A4 page setup
    sec = doc.sections[0]
    sec.page_width = Cm(21.0)
    sec.page_height = Cm(29.7)
    sec.top_margin = Cm(1.4)
    sec.bottom_margin = Cm(1.4)
    sec.left_margin = Cm(1.4)
    sec.right_margin = Cm(1.4)

    # Header banner table
    banner = doc.add_table(rows=1, cols=1)
    banner.alignment = WD_TABLE_ALIGNMENT.CENTER
    bc = banner.cell(0, 0)
    bc.width = Cm(18.2)
    set_cell_shading(bc, "0C4A6E")
    set_cell_margins(bc, top=180, bottom=180, left=220, right=220)

    p0 = bc.paragraphs[0]
    p0.paragraph_format.space_after = Pt(2)
    r0 = p0.add_run(f"{meta['courseCode']}  |  {meta['targetBoard']}")
    set_run_font(r0, size_pt=9, bold=True, color_rgb=(186, 230, 253))

    p1 = bc.add_paragraph()
    p1.paragraph_format.space_after = Pt(3)
    r1 = p1.add_run(meta["title"])
    set_run_font(r1, size_pt=17, bold=True, color_rgb=(255, 255, 255))

    p2 = bc.add_paragraph()
    p2.paragraph_format.space_after = Pt(4)
    r2 = p2.add_run(meta["subtitle"])
    set_run_font(r2, size_pt=10, bold=False, color_rgb=(224, 242, 254))

    p3 = bc.add_paragraph()
    p3.paragraph_format.space_after = Pt(0)
    r3 = p3.add_run(
        f"รวมทั้งหมด {meta['totalItems']} รายการ  •  ยืนยันจากภาพ {meta['verifiedItems']} รายการ  •  "
        f"รอตรวจยืนยันจากซองจริง {meta['unverifiedItems']} รายการ  •  อัปเดต {meta['updatedDate']}"
    )
    set_run_font(r3, size_pt=9, bold=True, color_rgb=(254, 243, 199))

    # Summary Table
    sh = doc.add_paragraph()
    sh.paragraph_format.space_before = Pt(10)
    sh.paragraph_format.space_after = Pt(4)
    set_run_font(sh.add_run("สารบัญสรุปรายการอุปกรณ์ทั้งหมดในกล่อง"), size_pt=12, bold=True, color_rgb=(12, 74, 110))

    sum_tbl = doc.add_table(rows=1, cols=5)
    sum_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(sum_tbl, color="CBD5E1", sz="4")
    col_widths = [Cm(1.1), Cm(7.9), Cm(3.4), Cm(3.6), Cm(2.2)]
    headers = ["#", "ชื่ออุปกรณ์", "หมวดหมู่", "ตำแหน่งในภาพ", "สถานะ"]
    hdr_row = sum_tbl.rows[0]
    for idx, text in enumerate(headers):
        cell = hdr_row.cells[idx]
        cell.width = col_widths[idx]
        set_cell_shading(cell, "E2E8F0")
        set_cell_margins(cell, top=50, bottom=50, left=70, right=70)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        if idx in (0, 4):
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        set_run_font(p.add_run(text), size_pt=8.5, bold=True, color_rgb=(15, 23, 42))

    for it in catalog["items"]:
        row = sum_tbl.add_row()
        prevent_row_split(row)
        c = cats[it["categoryId"]]
        vals = [
            f"#{it['order']:02d}",
            f"{it['name']} ({it['thaiName']})",
            c["shortLabel"],
            it["trayLocation"],
            "ยืนยัน" if it["status"] == "verified" else "รอตรวจซอง",
        ]
        for idx, val in enumerate(vals):
            cell = row.cells[idx]
            cell.width = col_widths[idx]
            set_cell_margins(cell, top=35, bottom=35, left=70, right=70)
            if it["status"] != "verified":
                set_cell_shading(cell, "FFFBEB")
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            if idx in (0, 4):
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            col_rgb = (146, 64, 14) if (idx == 4 and it["status"] != "verified") else (15, 23, 42)
            set_run_font(p.add_run(val), size_pt=8, bold=(idx in (0, 4)), color_rgb=col_rgb)

    doc.add_page_break()

    # Detailed Cards per Category
    for c in catalog["categories"]:
        c_items = [i for i in catalog["items"] if i["categoryId"] == c["id"]]
        if not c_items:
            continue

        ch = doc.add_paragraph()
        ch.paragraph_format.space_before = Pt(8)
        ch.paragraph_format.space_after = Pt(5)
        ch.paragraph_format.keep_with_next = True
        hex_c = c["color"].lstrip("#")
        rgb_c = tuple(int(hex_c[i:i+2], 16) for i in (0, 2, 4))
        set_run_font(ch.add_run(f"{c['label']}  ({len(c_items)} รายการ)"), size_pt=12.5, bold=True, color_rgb=rgb_c)

        for it in c_items:
            is_unv = it["status"] != "verified"
            card = doc.add_table(rows=1, cols=2)
            card.alignment = WD_TABLE_ALIGNMENT.CENTER
            set_table_borders(card, color=("F59E0B" if is_unv else "CBD5E1"), sz="6")
            row = card.rows[0]
            prevent_row_split(row)

            left_cell, right_cell = row.cells[0], row.cells[1]
            left_cell.width = Cm(5.1)
            right_cell.width = Cm(13.1)
            left_cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
            right_cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
            set_cell_margins(left_cell, top=90, bottom=90, left=90, right=90)
            set_cell_margins(right_cell, top=90, bottom=90, left=120, right=110)
            set_cell_shading(left_cell, "FFFFFF")
            if is_unv:
                set_cell_shading(right_cell, "FFFDF5")

            # Left: Product photo + compact specs
            lp = left_cell.paragraphs[0]
            lp.alignment = WD_ALIGN_PARAGRAPH.CENTER
            lp.paragraph_format.space_after = Pt(4)
            img_path = os.path.join(IMG_DIR, it["imageFile"])
            lp.add_run().add_picture(img_path, width=Cm(4.5))

            for k_lbl, v_txt in [
                ("รุ่น: ", it["model"]),
                ("จำนวน: ", it["qtyApprox"]),
                ("ตำแหน่ง: ", it["trayLocation"]),
                ("แรงดัน: ", it["voltage"]),
            ]:
                sp = left_cell.add_paragraph()
                sp.paragraph_format.space_after = Pt(1.5)
                set_run_font(sp.add_run(k_lbl), size_pt=7.8, bold=True, color_rgb=(100, 116, 139))
                set_run_font(sp.add_run(v_txt), size_pt=7.8, bold=False, color_rgb=(30, 41, 59))

            # Right: Title + What is it + Uses + Precautions
            rp = right_cell.paragraphs[0]
            rp.paragraph_format.space_after = Pt(1.5)
            set_run_font(rp.add_run(f"#{it['order']:02d}  {it['name']}"), size_pt=10.8, bold=True, color_rgb=(15, 23, 42))
            if is_unv:
                set_run_font(rp.add_run("   [รอตรวจยืนยันจากซองจริง]"), size_pt=8.5, bold=True, color_rgb=(180, 83, 9))

            rp_th = right_cell.add_paragraph()
            rp_th.paragraph_format.space_after = Pt(4)
            set_run_font(rp_th.add_run(it["thaiName"]), size_pt=9.2, bold=True, color_rgb=(3, 105, 161))

            rp_what = right_cell.add_paragraph()
            rp_what.paragraph_format.space_after = Pt(4)
            set_run_font(rp_what.add_run("คืออะไร: "), size_pt=9, bold=True, color_rgb=(15, 23, 42))
            set_run_font(rp_what.add_run(it["whatIsIt"]), size_pt=9, bold=False, color_rgb=(30, 41, 59))

            rp_uh = right_cell.add_paragraph()
            rp_uh.paragraph_format.space_after = Pt(1.5)
            set_run_font(rp_uh.add_run("ใช้ทำอะไร:"), size_pt=9, bold=True, color_rgb=(15, 23, 42))
            for u in it["whatItDoes"]:
                up = right_cell.add_paragraph()
                up.paragraph_format.left_indent = Cm(0.35)
                up.paragraph_format.space_after = Pt(1.5)
                set_run_font(up.add_run("• " + u), size_pt=8.7, bold=False, color_rgb=(30, 41, 59))

            rp_ph = right_cell.add_paragraph()
            rp_ph.paragraph_format.space_before = Pt(3)
            rp_ph.paragraph_format.space_after = Pt(1.5)
            set_run_font(rp_ph.add_run("ข้อควรระวังหลัก:"), size_pt=8.8, bold=True, color_rgb=(146, 64, 14))
            for pr in it["precautions"]:
                pp = right_cell.add_paragraph()
                pp.paragraph_format.left_indent = Cm(0.35)
                pp.paragraph_format.space_after = Pt(1.5)
                set_run_font(pp.add_run("⚠ " + pr), size_pt=8.5, bold=False, color_rgb=(120, 53, 15))

            spacer = doc.add_paragraph()
            spacer.paragraph_format.space_before = Pt(0)
            spacer.paragraph_format.space_after = Pt(4)

    # Resistor Quick Reference at End
    rh = doc.add_paragraph()
    rh.paragraph_format.space_before = Pt(8)
    rh.paragraph_format.space_after = Pt(4)
    set_run_font(rh.add_run("ตารางอ่านแถบสีตัวต้านทานที่พบบ่อยในชุด (Quick Reference)"), size_pt=11.5, bold=True, color_rgb=(12, 74, 110))
    rtbl = doc.add_table(rows=1, cols=3)
    rtbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(rtbl, color="CBD5E1", sz="4")
    r_widths = [Cm(2.6), Cm(5.8), Cm(9.8)]
    for idx, t in enumerate(["ค่าความต้านทาน", "แถบสี (4 แถบ ±5%)", "การใช้งานหลักกับ NodeMCU ESP8266"]):
        cell = rtbl.rows[0].cells[idx]
        cell.width = r_widths[idx]
        set_cell_shading(cell, "E2E8F0")
        set_cell_margins(cell, top=50, bottom=50, left=80, right=80)
        set_run_font(cell.paragraphs[0].add_run(t), size_pt=8.8, bold=True, color_rgb=(15, 23, 42))
    for rdata in [
        ("220 Ω", "แดง – แดง – น้ำตาล – ทอง", "จำกัดกระแสหลอด LED และจอ 7-Segment"),
        ("330 Ω", "ส้ม – ส้ม – น้ำตาล – ทอง", "จำกัดกระแส LED มาตรฐานสำหรับ GPIO 3.3V"),
        ("1 kΩ", "น้ำตาล – ดำ – แดง – ทอง", "R1 ตัวบนวงจรแบ่งแรงดัน (Voltage Divider) เข้าขา A0 / ECHO"),
        ("10 kΩ", "น้ำตาล – ดำ – ส้ม – ทอง", "R2 ตัวล่างวงจรแบ่งแรงดันคู่กับ LDR / Pull-up / Pull-down"),
    ]:
        row = rtbl.add_row()
        prevent_row_split(row)
        for idx, v in enumerate(rdata):
            cell = row.cells[idx]
            cell.width = r_widths[idx]
            set_cell_margins(cell, top=40, bottom=40, left=80, right=80)
            set_run_font(cell.paragraphs[0].add_run(v), size_pt=8.5, bold=(idx == 0), color_rgb=(15, 23, 42))

    doc.save(OUT_DOCX)
    print(f"[OK] Word DOCX -> {OUT_DOCX} ({os.path.getsize(OUT_DOCX)//1024} KB)")


# ---------------------------------------------------------------------------
# 4. DTM67-342_IoMT_Kit SYNC (JS DB + LOCAL IMAGES)
# ---------------------------------------------------------------------------
def sync_to_iomt_kit(catalog):
    os.makedirs(KIT_IMG_DIR, exist_ok=True)
    for it in catalog["items"]:
        src = os.path.join(IMG_DIR, it["imageFile"])
        dst = os.path.join(KIT_IMG_DIR, it["imageFile"])
        shutil.copy2(src, dst)

    js_payload = json.dumps(catalog, ensure_ascii=False, indent=2)
    js_content = (
        "/*\n"
        " * DTM67-342 IoMT Offline Exam Kit — Hardware Component Reference Catalog\n"
        " * Auto-generated from d:/Aduino/Component_Catalog/data/components_catalog.json\n"
        " * Populates window.IOMT_KIT.catalog (Zero ES Modules, file:// Offline Safe)\n"
        " */\n"
        "(function () {\n"
        "  'use strict';\n"
        "  if (!window.IOMT_KIT) return;\n"
        f"  window.IOMT_KIT.catalog = {js_payload};\n"
        "})();\n"
    )
    with open(KIT_DB_PATH, "w", encoding="utf-8") as f:
        f.write(js_content)
    print(f"[OK] IoMT Kit DB -> {KIT_DB_PATH} + {len(catalog['items'])} images copied to {KIT_IMG_DIR}")


def main():
    catalog = load_catalog()
    # Verify every image exists first
    missing = [it["imageFile"] for it in catalog["items"] if not os.path.exists(os.path.join(IMG_DIR, it["imageFile"]))]
    if missing:
        print(f"[ERROR] Missing images ({len(missing)}): {missing}")
        sys.exit(1)

    build_markdown(catalog)
    build_html_and_pdf(catalog)
    build_docx(catalog)
    sync_to_iomt_kit(catalog)
    print("\nALL 5 FORMATS BUILT SUCCESSFULLY!")


if __name__ == "__main__":
    main()
