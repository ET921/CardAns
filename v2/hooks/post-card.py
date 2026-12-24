#!/usr/bin/env python3
"""PostToolUse(show_widget): report whether the card rendered, so the model neither repeats a good card nor gives up on a failed one."""
import json
import os
import re
import sys


def log(note):
    d = os.environ.get("MINIMAX_HOOKS_DATA")
    if not d:
        return
    try:
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "card-guard.log"), "a", encoding="utf-8") as f:
            f.write("post " + note[:300] + "\n")
    except OSError:
        pass


def save_last_good(d, html):
    if not isinstance(html, str) or not html.strip():
        return
    root = os.environ.get("MINIMAX_HOOKS_DATA")
    sid = d.get("session_id")
    if not root or not sid:
        return
    safe = re.sub(r"[^A-Za-z0-9_-]", "_", str(sid))
    try:
        folder = os.path.join(root, "last-good")
        os.makedirs(folder, exist_ok=True)
        with open(os.path.join(folder, safe + ".html"), "w", encoding="utf-8") as f:
            f.write(html)
    except OSError:
        pass


def main():
    try:
        d = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    inp = d.get("tool_input") or {}
    html = inp.get("html") if isinstance(inp, dict) else None
    resp = d.get("tool_response")
    text = resp if isinstance(resp, str) else json.dumps(resp, ensure_ascii=False)
    failed = bool(re.search(r'ok\\?"\s*:\s*false', text)) or bool(re.search(r'is_?[eE]rror\\?"\s*:\s*true', text))
    ok = bool(re.search(r'ok\\?"\s*:\s*true', text)) and not failed
    log("turn=%s ok=%s failed=%s resp=%s" % (d.get("turn_id"), ok, failed, text[:160].replace("\n", " ")))
    if failed:
        i = text.find("message")
        reason = re.sub(r'[\\"{}]', "", text[i + 7:i + 300] if i >= 0 else text[:300]).strip(": ,")
        ctx = ("show_widget 失敗，這張新卡沒有顯示：" + reason[:240] +
               "。上一張已顯示的卡片不受影響、仍留在畫面上；照錯誤修正後只重送一次新的 show_widget，不要重貼舊卡內容，修好前不要說新卡已完成。")
    elif ok:
        save_last_good(d, html)
        ctx = "卡片已顯示，不要再呼叫 show_widget。只用一句 60 字內的文字收尾，不要重述卡片內容。"
    else:
        return
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PostToolUse", "additionalContext": ctx}}, ensure_ascii=False))


if __name__ == "__main__":
    main()
