#!/usr/bin/env python3
"""Stop hook: the turn must contain a show_widget card; text outside it is one short sentence."""
import base64
import glob
import json
import os
import re
import sys

DATA = os.path.expanduser("~/.minimax")
PLAIN = re.compile(r"純文字|纯文本|plain text|不要卡片|不用卡片", re.I)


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
    widget = False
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
                    widget = True
    return seen, widget, user_text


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
    if re.search(r"(?m)^\s*(?:[-*+\u2022]|\d+[.)\u3001]|#{1,6}\s)", msg):
        bad.append("含清單或標題")
    if "\n" in msg:
        bad.append("分成多行")
    plain = re.sub(r"\s+", " ", msg)
    if len([s for s in re.split(r"[。！？!?]+", plain) if s.strip()]) > 1:
        bad.append("超過一句")
    if len(plain) > 60:
        bad.append("超過 60 字")
    seen = widget = None
    path = messages_path(d.get("session_id"))
    if path:
        try:
            seen, widget, user_text = turn_info(path, d.get("turn_id"))
            if seen and not widget and not PLAIN.search(user_text[-600:]):
                bad.append("本輪沒有呼叫 show_widget")
        except OSError:
            pass
    log("turn=%s seen=%s widget=%s bad=%s len=%d" % (d.get("turn_id"), seen, widget, bad, len(plain)))
    if bad:
        sys.stderr.write("回覆不符規範(" + "、".join(bad) + ")。全文放進 show_widget 卡片(mc-panel 分段),卡片外只留一句 60 字內的結論。")
        sys.exit(2)


if __name__ == "__main__":
    main()
