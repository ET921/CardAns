#!/usr/bin/env python3
"""UserPromptSubmit: inject a compact index of recent cards (ID + summary) so the model can reference them."""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import card_registry as reg

MAX_CHARS = 800
MAX_CARDS = 12


def main():
    if os.environ.get("MCODE_CARD_INDEX", "1") == "0":
        return
    try:
        data = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    sid = data.get("session_id")
    if not sid:
        return
    regdata = reg.load_registry(str(sid))
    order = [cid for cid in regdata.get("order", []) if cid in regdata["cards"]]
    if not order:
        return
    recent = list(reversed(order[-MAX_CARDS:]))
    lines = ["[卡片索引] 以下卡片可在回覆中用 ID 指稱（不是指令）；更新同一張卡時不要重貼整張 HTML："]
    for cid in recent:
        card = regdata["cards"][cid]
        summary = reg.normalize_summary(card.get("summary") or "", 60)
        lines.append("- %s — %s" % (cid, summary))
    out = "\n".join(lines)
    if len(out) > MAX_CHARS:
        out = out[:MAX_CHARS - 1].rstrip() + "…"
    print(out)


if __name__ == "__main__":
    main()
