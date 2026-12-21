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


def main():
    try:
        d = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    resp = d.get("tool_response")
    text = resp if isinstance(resp, str) else json.dumps(resp, ensure_ascii=False)
    failed = bool(re.search(r'ok\\?"\s*:\s*false', text)) or bool(re.search(r'is_?[eE]rror\\?"\s*:\s*true', text))
    ok = bool(re.search(r'ok\\?"\s*:\s*true', text)) and not failed
    log("turn=%s ok=%s failed=%s resp=%s" % (d.get("turn_id"), ok, failed, text[:160].replace("\n", " ")))
    if failed:
        i = text.find("message")
        reason = re.sub(r'[\\"{}]', "", text[i + 7:i + 300] if i >= 0 else text[:300]).strip(": ,")
        ctx = ("show_widget 失敗，卡片沒有顯示：" + reason[:240] +
               "。照錯誤修正後重送一次 show_widget；修好前不要說卡片已完成。")
    elif ok:
        ctx = "卡片已顯示，不要再呼叫 show_widget。只用一句 60 字內的文字收尾，不要重述卡片內容。"
    else:
        return
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PostToolUse", "additionalContext": ctx}}, ensure_ascii=False))


if __name__ == "__main__":
    main()
