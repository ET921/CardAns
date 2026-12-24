#!/usr/bin/env python3
"""UserPromptSubmit: inject a tiny card index only when the prompt may reference or update a card."""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import card_registry as reg

MAX_CARDS = 5
SUMMARY_MAX = 20
TRIGGER = re.compile(r"更新|修改|調整|改參數|引用|同一張|上一張|這張卡|那張卡|重出|再出|卡片|mc-card|data-mc-set", re.I)


def log(line):
    d = os.environ.get("MINIMAX_HOOKS_DATA")
    if not d:
        return
    try:
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "card-index.log"), "a", encoding="utf-8") as f:
            f.write(line[:300] + "\n")
    except OSError:
        pass


def main():
    if os.environ.get("MCODE_CARD_INDEX", "1") == "0":
        return
    try:
        data = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    prompt = data.get("prompt") or data.get("user_prompt") or ""
    if isinstance(prompt, list):
        prompt = " ".join(str(x) for x in prompt)
    if not TRIGGER.search(prompt or ""):
        log("keys=%s trigger=no" % sorted(data.keys()))
        return
    sid = data.get("session_id")
    if not sid:
        return
    regdata = reg.load_registry(str(sid))
    order = [cid for cid in regdata.get("order", []) if cid in regdata["cards"]]
    if not order:
        return
    recent = list(reversed(order[-MAX_CARDS:]))
    lines = ["[卡片索引] 用 ID 指稱或引用更新同一張卡，不要重貼 HTML："]
    for cid in recent:
        summary = reg.normalize_summary(regdata["cards"][cid].get("summary") or "", SUMMARY_MAX)
        lines.append("- %s — %s" % (cid, summary))
    out = "\n".join(lines)[:420]
    log("keys=%s trigger=yes cards=%d" % (sorted(data.keys()), len(recent)))
    print(out)


if __name__ == "__main__":
    main()
