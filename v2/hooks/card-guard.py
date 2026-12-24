#!/usr/bin/env python3
"""PreToolUse(show_widget): auto-fix common spec violations and inject only the card CSS the card uses."""
import base64
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.expanduser("~/.minimax")
EXPLAIN = re.compile(r"什麼是|什么是|是什麼|是什么|原理|怎麼運作|怎么运作|如何運作|運作方式|機制|机制|講解|讲解|解釋一下|解释一下|圖解|图解|explain|how does|what is", re.I)
NO_DIAGRAM = re.compile(r"不用圖|不要圖|不需要圖|no diagram", re.I)
DIAGRAM = re.compile(r"<svg|<canvas|viz-chart|data-mc-chart|THREE\.|vibe-3d", re.I)
REMINDER = re.compile(r"<(system-reminder|plugin-hook-context|untrusted_gen_ui_state)>[\s\S]*?</\1>", re.I)
CSS_LINES = [l for l in open(os.path.join(HERE, "mc-base.css"), encoding="utf-8").read().splitlines() if l.strip()]
BASE_LINK = "jsdelivr.net/gh/ET921/html-ans"
CSS_VERSION = "v2.9"
LINK_URL = "https://cdn.jsdelivr.net/gh/ET921/html-ans@" + CSS_VERSION + "/v2/hooks/mc-base.css"
KIT_URL = "https://cdn.jsdelivr.net/gh/ET921/html-ans@" + CSS_VERSION + "/v2/hooks/mc-kit.js"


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
        elif any(k in used or any(k.startswith(u + "-") for u in used) for k in keys):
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


def fix_ids(html):
    seen = set()
    changed = []

    def repl(m):
        q, v = m.group(1), m.group(2)
        if v in seen:
            i = 2
            nv = v + "-" + str(i)
            while nv in seen:
                i += 1
                nv = v + "-" + str(i)
            seen.add(nv)
            changed.append(v)
            return "id=" + q + nv + q
        seen.add(v)
        return m.group(0)

    out = re.sub(r"(?<![A-Za-z0-9_-])id\s*=\s*([\"'])([^\"']+)\1", repl, html)
    return out, changed


def looks_truncated(html):
    s = html.rstrip()
    if s.endswith(">"):
        pass
    elif s.endswith("```"):
        pass
    else:
        return True
    for tag in ("div", "table", "section", "label", "svg"):
        opens = len(re.findall(r"<" + tag + r"\b", html))
        closes = len(re.findall(r"</" + tag + r"\s*>", html))
        if opens > closes:
            return True
    return False


def fix_html(html):
    notes = []
    out = html
    m = re.match(r"^\s*```[A-Za-z0-9_-]*\s*\n([\s\S]*?)\n```\s*$", out)
    if m:
        out = m.group(1)
        notes.append("移除 Markdown 圍欄")
    new = re.sub(r"html-ans@[0-9A-Za-z.]+/v2/hooks/(mc-base\.css|mc-kit\.js)", lambda m: "html-ans@" + CSS_VERSION + "/v2/hooks/" + m.group(1), out)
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
    new, dup_ids = fix_ids(out)
    if dup_ids:
        notes.append("重複 id 自動改名：" + "、".join(sorted(set(dup_ids))[:5]))
        out = new
    if not re.search(r"class\s*=\s*[\"'][^\"']*\bmc-root\b", out):
        out = '<div class="mc-root stack">' + out + "</div>"
        notes.append("補最外層 mc-root")
    if re.search(r"data-mc-(steps|quiz|key|ask|play|math|chart|progress|ring|units|chips|carousel|sheet|points|motion|audit)|mc-carousel|window\.mcq|\bmcq\.push|\bmcKit\.", out) and "mc-kit.js" not in out:
        out = out + "<script src='" + KIT_URL + "'></script>"
        notes.append("補上 mc-kit.js 載入")
    if 'id="mc-base"' not in out and "mc-base.css" not in out:
        css = needed_css(out)
        if css:
            out = '<style id="mc-base">' + css + "</style>" + out
        notes.append("卡片缺 CSS link,展開檢視會無樣式;請在第一行加 <link rel='stylesheet' href='" + LINK_URL + "'>")
    return out, notes


def user_text_for(data):
    sid = data.get("session_id")
    if not sid:
        return ""
    suffix = "session_" + base64.b64encode(sid.encode()).decode().rstrip("=")
    hits = glob.glob(os.path.join(DATA, "v2", "sessions", "*", "*", "*", "*" + suffix, "messages.jsonl"))
    if not hits:
        return ""
    turn_id = data.get("turn_id")
    first = ""
    last = ""
    try:
        with open(hits[0], encoding="utf-8") as f:
            for line in f:
                try:
                    o = json.loads(line)
                except ValueError:
                    continue
                m = o.get("message") or {}
                if m.get("role") != "user":
                    continue
                c = m.get("content")
                text = c if isinstance(c, str) else " ".join(b.get("text", "") for b in (c or []) if isinstance(b, dict) and b.get("type") == "text")
                text = REMINDER.sub("", text).strip()
                if not text or text.startswith("回覆不符規範"):
                    continue
                if turn_id and o.get("turn_id") == turn_id and not first:
                    first = text
                last = text
    except OSError:
        return ""
    return first or last


def denied_before(key, fname="diagram-denied.txt"):
    d = os.environ.get("MINIMAX_HOOKS_DATA")
    if not d:
        return True
    path = os.path.join(d, fname)
    try:
        seen = set(open(path, encoding="utf-8").read().split())
    except OSError:
        seen = set()
    if key in seen:
        return True
    try:
        os.makedirs(d, exist_ok=True)
        with open(path, "a", encoding="utf-8") as f:
            f.write(key + "\n")
    except OSError:
        return True
    return False


def log(data, note):
    d = os.environ.get("MINIMAX_HOOKS_DATA")
    if not d:
        return
    try:
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "card-guard.log"), "a", encoding="utf-8") as f:
            f.write("keys=%s turn=%s %s\n" % (sorted(data.keys()), data.get("turn_id"), note))
    except OSError:
        pass


def main():
    try:
        data = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    inp = data.get("tool_input") or {}
    html = inp.get("html")
    if not isinstance(html, str):
        return
    if not html.strip():
        log(data, "deny-empty")
        emit({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
              "permissionDecisionReason": "卡片 html 是空的，這張卡還沒顯示；已顯示的舊卡不受影響。請把完整卡片放進 show_widget 的 html 再送一次。"}})
    out, notes = fix_html(html)
    user = user_text_for(data)
    key = "%s:%s" % (data.get("session_id"), data.get("turn_id") or hash(user))
    if looks_truncated(out) and not denied_before(key, "invalid-denied.txt"):
        log(data, "deny-truncated")
        emit({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
              "permissionDecisionReason": "卡片 html 看起來被截斷或有標籤未閉合，這張卡還沒顯示；已顯示的舊卡不受影響。請重送完整 html（可拆成較短卡片）。"}})
    if user and len(user) <= 200 and EXPLAIN.search(user) and not NO_DIAGRAM.search(user) and not DIAGRAM.search(out):
        if not denied_before(key):
            log(data, "deny-no-diagram")
            emit({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
                  "permissionDecisionReason": "講解類問題的卡片要有一幅 SVG 圖解。請讀 mcode-card-style/references/vibe-widget.md，把分步圖加進同一張卡片，再呼叫一次 show_widget。這張卡還沒顯示，不會重複。"}})
    log(data, "ok notes=%s" % notes)
    if out == html and not notes:
        return
    hso = {"hookEventName": "PreToolUse"}
    if notes:
        hso["additionalContext"] = "card-guard 已自動修正:" + "、".join(notes) + "。"
    if out != html:
        new_input = dict(inp)
        new_input["html"] = out
        hso["updatedInput"] = new_input
    emit({"hookSpecificOutput": hso})


if __name__ == "__main__":
    main()
