#!/usr/bin/env python3
"""PreToolUse(show_widget): auto-fix common spec violations and inject only the card CSS the card uses."""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
CSS_LINES = [l for l in open(os.path.join(HERE, "mc-base.css"), encoding="utf-8").read().splitlines() if l.strip()]
BASE_LINK = "jsdelivr.net/gh/ET921/html-ans"
CSS_VERSION = "v2.4"
LINK_URL = "https://cdn.jsdelivr.net/gh/ET921/html-ans@" + CSS_VERSION + "/v2/hooks/mc-base.css"


def emit(obj):
    print(json.dumps(obj, ensure_ascii=False))
    sys.exit(0)


def needed_css(html):
    used = set(re.findall(r"mc-[a-z0-9-]+", html))
    keep = []
    for line in CSS_LINES:
        sel = line.split("{", 1)[0]
        keys = [c for c in re.findall(r"\.(mc-[a-z0-9-]+)", sel) if c != "mc-root"]
        if not keys:
            keep.append(line)
        elif keys[0] == "mc-tablewrap":
            if "mc-table" in used or "mc-tablewrap" in used:
                keep.append(line)
        elif keys[0] in used:
            keep.append(line)
    return "\n".join(keep)


def fix_tables(html):
    out = []
    pos = 0
    for m in re.finditer(r"<table\b([^>]*)>[\s\S]*?</table\s*>", html, re.I):
        block = m.group(0)
        if "mc-table" not in m.group(1):
            if re.search(r"class\s*=\s*[\"']", m.group(1)):
                block = re.sub(r"(<table\b[^>]*?class\s*=\s*[\"'])", r"\1mc-table ", block, count=1, flags=re.I)
            else:
                block = re.sub(r"<table\b", '<table class="table table-sm mc-table"', block, count=1, flags=re.I)
        wrapped = re.search(r"""class=["'][^"']*\bmc-tablewrap\b[^"']*["'][^>]*>\s*$""", html[:m.start()])
        out.append(html[pos:m.start()])
        out.append(block if wrapped else '<div class="mc-tablewrap">' + block + "</div>")
        pos = m.end()
    out.append(html[pos:])
    return "".join(out)


def fix_html(html):
    notes = []
    out = html
    new = re.sub(r"html-ans@[0-9A-Za-z.]+/v2/hooks/mc-base\.css", "html-ans@" + CSS_VERSION + "/v2/hooks/mc-base.css", out)
    if new != out:
        notes.append("CSS link 版本更新為 " + CSS_VERSION)
        out = new
    new = re.sub(r"<!doctype[^>]*>|</?(?:html|head|body)\b[^>]*>", "", out, flags=re.I)
    if new != out:
        notes.append("移除 html/head/body 外殼")
        out = new
    if re.search(r"<h1[\s>]", out, re.I):
        out = re.sub(r"<h1\b[^>]*>", '<p class="text-lg font-medium">', out, flags=re.I)
        out = re.sub(r"</h1\s*>", "</p>", out, flags=re.I)
        notes.append("h1 改為 text-lg font-medium")

    def strip_fs(m):
        return m.group(1) + re.sub(r"font-size\s*:[^;]*;?", "", m.group(2)) + m.group(3)

    new = re.sub(r'(style\s*=\s*")([^"]*)(")', strip_fs, out, flags=re.I)
    new = re.sub(r"(style\s*=\s*')([^']*)(')", strip_fs, new, flags=re.I)
    if new != out:
        notes.append("移除行內 font-size")
        out = new
    new = fix_tables(out)
    if new != out:
        notes.append("表格補 mc-table 與 mc-tablewrap")
        out = new
    if not re.search(r"class\s*=\s*[\"'][^\"']*\bmc-root\b", out):
        out = '<div class="mc-root stack">' + out + "</div>"
        notes.append("補最外層 mc-root")
    if 'id="mc-base"' not in out and BASE_LINK not in out:
        css = needed_css(out)
        if css:
            out = '<style id="mc-base">' + css + "</style>" + out
        notes.append("卡片缺 CSS link,展開檢視會無樣式;請在第一行加 <link rel='stylesheet' href='" + LINK_URL + "'>")
    return out, notes


def main():
    try:
        data = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    inp = data.get("tool_input") or {}
    html = inp.get("html")
    if not isinstance(html, str):
        return
    out, notes = fix_html(html)
    if out == html:
        return
    new_input = dict(inp)
    new_input["html"] = out
    hso = {"hookEventName": "PreToolUse", "updatedInput": new_input}
    if notes:
        hso["additionalContext"] = "card-guard 已自動修正:" + "、".join(notes) + "。基準 CSS 由 hook 注入,不用自寫。"
    emit({"hookSpecificOutput": hso})


if __name__ == "__main__":
    main()
