#!/usr/bin/env python3
"""Stop safety net for CardAns + native Live UI fusion.

Uses card_policy over ALL assistant text in the turn. Allows at most 2 retries per turn
via our own counter (never relies on stop_hook_active alone), so raw HTML pasted in a
Stop-hook continuation is still caught without risking an infinite loop.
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
        with open(os.path.join(d, "reply-guard.log"), "a", encoding="utf-8") as f:
            f.write(line[:300] + "\n")
    except OSError:
        pass


def main():
    try:
        d = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    info = cp.inspect_turn(cp.transcript_for(d), d.get("turn_id"))
    extra = (d.get("last_assistant_message") or "").strip()
    if extra:
        if extra not in info["assistant_texts"]:
            info["assistant_texts"].append(extra)
        info.setdefault("msg_texts", []).append(extra)
    blocked, label, reason, notes = cp.evaluate(info)
    cnt = 0
    if blocked:
        cnt = cp.bump_block_count(d.get("session_id"), d.get("turn_id"))
    log("turn=%s stop_active=%s decision=%s cnt=%s notes=%s" % (
        d.get("turn_id"), d.get("stop_hook_active"), label, cnt, notes))
    if blocked and cnt <= 2:
        sys.stderr.write(reason)
        sys.exit(2)


if __name__ == "__main__":
    main()
