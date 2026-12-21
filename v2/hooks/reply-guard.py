#!/usr/bin/env python3
"""Stop hook: the final assistant message outside the widget card must be one short sentence."""
import json
import re
import sys


def main():
    try:
        d = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    if d.get("stop_hook_active"):
        return
    msg = (d.get("last_assistant_message") or "").strip()
    if not msg:
        return
    bad = []
    if re.search(r"(?m)^\s*(?:[-*+•]|\d+[.)、]|#{1,6}\s)", msg):
        bad.append("含清單或標題")
    if "\n" in msg:
        bad.append("分成多行")
    plain = re.sub(r"\s+", " ", msg)
    sentences = [s for s in re.split(r"[。！？!?]+", plain) if s.strip()]
    if len(sentences) > 1:
        bad.append("超過一句")
    if len(plain) > 60:
        bad.append("超過 60 字")
    if bad:
        sys.stderr.write("最後的文字回覆不符規範(" + "、".join(bad) + "):回覆全文必須放進 show_widget 卡片面板(mc-panel / mc-head / mc-pad / mc-foot 分段),卡片外只留一句 60 字以內的結論或指向。請改用 show_widget 卡片重寫,並把文字縮成一句。")
        sys.exit(2)


if __name__ == "__main__":
    main()
