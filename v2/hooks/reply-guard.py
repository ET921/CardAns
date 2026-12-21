#!/usr/bin/env python3
"""Stop hook: the turn must contain a show_widget card (with a diagram for explanations); text outside it is one short sentence."""
import base64
import glob
import json
import os
import re
import sys

DATA = os.path.expanduser("~/.minimax")
PLAIN = re.compile(r"純文字|纯文本|plain text|不要卡片|不用卡片", re.I)
NO_DIAGRAM = re.compile(r"不用圖|不要圖|不需要圖|no diagram", re.I)
EXPLAIN = re.compile(r"什麼是|什么是|是什麼|是什么|原理|怎麼運作|怎么运作|如何運作|運作方式|機制|机制|講解|讲解|解釋一下|解释一下|圖解|图解|explain|how does|what is", re.I)
DIAGRAM = re.compile(r"<svg|<canvas|viz-chart|THREE\.|vibe-3d", re.I)
REMINDER = re.compile(r"<(system-reminder|plugin-hook-context|untrusted_gen_ui_state)>[\s\S]*?</\1>", re.I)


def log(line):
    d = os.environ.get("MINIMAX_HOOKS_DATA")
    if not d:
        return
    try:
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "reply-guard.log"), "a", encoding="utf-8") as f:
            f.write(line[:300] + "\n")
    except OSError:
        pass


def messages_path(session_id):
    if not session_id:
        return None
    suffix = "session_" + base64.b64encode(session_id.encode()).decode().rstrip("=")
    hits = glob.glob(os.path.join(DATA, "v2", "sessions", "*", "*", "*", "*" + suffix, "messages.jsonl"))
    return hits[0] if hits else None


def widget_html(block):
    a = block.get("arguments")
    if isinstance(a, str):
        try:
            a = json.loads(a)
        except ValueError:
            a = {}
    return (a.get("html") or "") if isinstance(a, dict) else ""


def turn_info(path, turn_id):
    rows = []
    with open(path, encoding="utf-8") as f:
        for line in f:
            try:
                rows.append(json.loads(line))
            except ValueError:
                continue
    if not turn_id:
        for o in reversed(rows):
            if (o.get("message") or {}).get("role") == "user":
                turn_id = o.get("turn_id")
                break
    seen = False
    widgets = []
    user_text = ""
    for o in rows:
        if o.get("turn_id") != turn_id:
            continue
        seen = True
        m = o.get("message") or {}
        c = m.get("content")
        if m.get("role") == "user" and not user_text:
            if isinstance(c, str):
                user_text = c
            else:
                user_text = " ".join(b.get("text", "") for b in (c or []) if isinstance(b, dict) and b.get("type") == "text")
        if isinstance(c, list):
            for b in c:
                if isinstance(b, dict) and b.get("type") == "toolCall" and b.get("name") == "show_widget":
                    widgets.append(widget_html(b))
    return seen, widgets, REMINDER.sub("", user_text).strip()


def main():
    try:
        d = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    if d.get("stop_hook_active"):
        return
    msg = (d.get("last_assistant_message") or "").strip()
    if not msg or "<deliver-assets" in msg:
        return
    bad = []
    need_diagram = False
    if re.search(r"(?m)^\s*(?:[-*+\u2022]|\d+[.)\u3001]|#{1,6}\s)", msg):
        bad.append("含清單或標題")
    if "\n" in msg:
        bad.append("分成多行")
    plain = re.sub(r"\s+", " ", msg)
    if len([s for s in re.split(r"[。！？!?]+", plain) if s.strip()]) > 1:
        bad.append("超過一句")
    if len(plain) > 60:
        bad.append("超過 60 字")
    seen = widgets = None
    path = messages_path(d.get("session_id"))
    if path:
        try:
            seen, widgets, user = turn_info(path, d.get("turn_id"))
            if seen and not widgets and not PLAIN.search(user):
                bad.append("本輪沒有呼叫 show_widget")
            elif seen and widgets and len(user) <= 200 and EXPLAIN.search(user) and not NO_DIAGRAM.search(user) \
                    and not any(DIAGRAM.search(h) for h in widgets):
                bad.append("講解類回覆缺少圖解")
                need_diagram = True
        except OSError:
            pass
    log("turn=%s seen=%s widgets=%s bad=%s len=%d" % (d.get("turn_id"), seen, len(widgets) if widgets is not None else None, bad, len(plain)))
    if bad:
        tip = "全文放進 show_widget 卡片(mc-panel 分段),卡片外只留一句 60 字內的結論。"
        if need_diagram:
            tip += "講解類請依 mcode-card-style/references/vibe-widget.md 在卡片內加入分步 SVG 圖解。"
        sys.stderr.write("回覆不符規範(" + "、".join(bad) + ")。" + tip)
        sys.exit(2)


if __name__ == "__main__":
    main()
