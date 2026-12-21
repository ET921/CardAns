#!/usr/bin/env python3
"""PreToolUse(show_widget) harness guard: inject canonical card CSS, wrap mc-tables, reject off-spec cards."""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE_CSS = open(os.path.join(HERE, "mc-base.css"), encoding="utf-8").read().strip()


def emit(obj):
    print(json.dumps(obj, ensure_ascii=False))
    sys.exit(0)


def deny(reason):
    emit({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
                                 "permissionDecisionReason": reason}})


def main():
    try:
        data = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    inp = data.get("tool_input") or {}
    html = inp.get("html")
    if not isinstance(html, str):
        return
    problems = []
    if not re.search(r'class="[^"]*\bmc-root\b', html) and not re.search(r"class='[^']*\bmc-root\b", html):
        problems.append('最外層缺少 class="mc-root stack" 容器')
    if re.search(r"<h1[\s>]", html, re.I):
        problems.append("卡片內不可使用 h1")
    for m in re.finditer(r'<[^>]+\bstyle\s*=\s*["\']([^"\']*)["\'][^>]*>', html, re.S | re.I):
        if re.search(r"font-size\s*:", m.group(1), re.I):
            problems.append("不可用行內 style 寫 font-size,請改用 text-lg/text-sm/text-xs 或 mc-num")
            break
    if problems:
        deny("卡片不符合 mcode-card-style:" + ";".join(problems) + "。請依 mcode-card-style skill 重寫後再呼叫 show_widget。")
    out = html
    pieces = []
    pos = 0
    for m in re.finditer(r"<table\b[^>]*\bmc-table\b[^>]*>[\s\S]*?</table\s*>", out):
        before = out[:m.start()]
        if re.search(r'<div[^>]*class="[^"]*\bmc-tablewrap\b[^"]*"[^>]*>\s*$', before):
            continue
        pieces.append(out[pos:m.start()])
        pieces.append('<div class="mc-tablewrap">' + m.group(0) + "</div>")
        pos = m.end()
    pieces.append(out[pos:])
    out = "".join(pieces)
    if 'id="mc-base"' not in out:
        out = '<style id="mc-base">' + BASE_CSS + "</style>" + out
    new_input = dict(inp)
    new_input["html"] = out
    emit({"hookSpecificOutput": {"hookEventName": "PreToolUse", "updatedInput": new_input}})


if __name__ == "__main__":
    main()
