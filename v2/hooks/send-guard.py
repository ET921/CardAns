#!/usr/bin/env python3
"""PreToolUse(session_send): stop a turn from using a cross-session message as its answer.

Long structured sends are only allowed when the user explicitly delegated a message.
One retry budget of two denials per turn, then fail open.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import card_policy as cp


def log(line):
    d = os.environ.get("MINIMAX_HOOKS_DATA")
    if not d:
        return
    try:
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "send-guard.log"), "a", encoding="utf-8") as f:
            f.write(line[:300] + "\n")
    except OSError:
        pass


def main():
    try:
        d = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    inp = d.get("tool_input") or {}
    content = inp.get("content") if isinstance(inp, dict) else ""
    if not isinstance(content, str):
        return
    info = cp.inspect_turn(cp.transcript_for(d), d.get("turn_id"))
    user = info["user_text"]
    if cp.PLAIN.search(user) or cp.DELEGATE_RE.search(user):
        log("turn=%s allow delegated" % d.get("turn_id"))
        return
    sp = re.sub(r"\s+", " ", content).strip()
    raw_html = bool(cp.RAW_HTML.search(content))
    long_send = len(sp) > 200 or "\n" in content.strip() or bool(cp.LIST_OR_HEADING.search(content)) or bool(cp.MD_TABLE.search(content))
    if not long_send and not raw_html:
        log("turn=%s allow short" % d.get("turn_id"))
        return
    count = cp.bump_block_count(d.get("session_id"), str(d.get("turn_id")) + ":send")
    if count > 2:
        log("turn=%s fail-open count=%d" % (d.get("turn_id"), count))
        return
    if raw_html:
        reason = ("不要在跨 session 訊息中貼 HTML 標籤或原始碼；HTML 只能放在 show_widget 的 html 參數。"
                  "請先在本 session 出卡，再只用一句短摘要（連同 ID 不超過 200 字）回報。")
    elif not info["widgets"]:
        reason = ("跨 session 回報不可取代本 session 的卡片回答。請先在同一 session 用 show_widget 完成回覆"
                  "（原生視覺用原生卡，文字整理用 CardAns 卡），再用 session_send 只送一句短摘要（連同 ID 不超過 200 字）與原 session ID／卡 ID。")
    else:
        reason = ("跨 session 回報不應重複整份正文。請把 session_send 內容縮成一句短摘要"
                  "（可附原 session ID／卡片 ID），完整正文留在原 session 的卡裡。")
    log("turn=%s deny widgets=%d len=%d count=%d" % (d.get("turn_id"), len(info["widgets"]), len(sp), count))
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny", "permissionDecisionReason": reason}}, ensure_ascii=False))


if __name__ == "__main__":
    main()
