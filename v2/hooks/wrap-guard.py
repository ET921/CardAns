#!/usr/bin/env python3
"""PreToolUse(wrap_up): validate whole-turn text policy before ending the turn.

Blocking inside the tool loop keeps recovery in the same assistant turn with tool calls,
avoiding the Stop-hook fake-user-message trap that led to raw HTML dumped as text.
"""
import json
import os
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
        with open(os.path.join(d, "wrap-guard.log"), "a", encoding="utf-8") as f:
            f.write(line[:300] + "\n")
    except OSError:
        pass


def main():
    try:
        d = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    path = cp.transcript_for(d)
    info = cp.inspect_turn(path, d.get("turn_id"))
    blocked, label, reason, notes = cp.evaluate(info)
    log("turn=%s decision=%s notes=%s" % (d.get("turn_id"), label, notes))
    if blocked:
        print(json.dumps({
            "hookSpecificOutput": {
                "hookEventName": "PreToolUse",
                "permissionDecision": "deny",
                "permissionDecisionReason": reason + "（修正格式後才可呼叫 wrap_up；也可直接結束文字回覆，但文字仍受 Stop 守門檢查。）",
            }
        }, ensure_ascii=False))


if __name__ == "__main__":
    main()
