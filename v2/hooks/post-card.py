#!/usr/bin/env python3
"""PostToolUse(show_widget): report whether the card rendered, promote pending card records, and keep last-good."""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import card_registry as reg
import viz_router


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
    cardans = viz_router.is_cardans_html(html)
    resp = d.get("tool_response")
    text = resp if isinstance(resp, str) else json.dumps(resp, ensure_ascii=False)
    failed = bool(re.search(r'ok\\?"\s*:\s*false', text)) or bool(re.search(r'is_?[eE]rror\\?"\s*:\s*true', text))
    ok = bool(re.search(r'ok\\?"\s*:\s*true', text)) and not failed
    tool_use_id = str(d.get("tool_use_id") or "")
    pending = reg.read_pending(tool_use_id) if tool_use_id else None
    log("turn=%s ok=%s failed=%s pending=%s resp=%s" % (d.get("turn_id"), ok, failed, bool(pending), text[:160].replace("\n", " ")))
    if failed:
        if not cardans and not pending:
            log("route=native failed (no context)")
            return
        reason = ""
        if isinstance(resp, str):
            try:
                obj = json.loads(resp)
                reason = str((obj.get("error") or {}).get("message") or obj.get("message") or "")
            except ValueError:
                reason = ""
        if not reason:
            obj = resp if isinstance(resp, dict) else {}
            reason = str(((obj.get("error") or {}).get("message") if isinstance(obj.get("error"), dict) else "") or obj.get("message") or "")
        if not reason:
            i = text.find("message")
            reason = re.sub(r'[\\"{}]', "", text[i + 7:i + 300] if i >= 0 else text[:300]).strip(": ,")
        prefix = ""
        if pending:
            if pending.get("isRef"):
                prefix = "引用卡沒有顯示，舊卡仍在；確認 data-mc-ref 與 data-mc-set 後重送一次。"
            reg.remove_pending(tool_use_id)
        ctx = (prefix + "show_widget 失敗，這張新卡沒有顯示：" + reason[:240] +
               "。上一張已顯示的卡片不受影響、仍留在畫面上；照錯誤修正後只重送一次新的 show_widget，不要重貼舊卡內容，修好前不要說新卡已完成。")
    elif ok:
        if not cardans and not pending:
            log("route=native ok (silent)")
            return
        card_id = ""
        if pending:
            try:
                card = dict(pending.get("card") or {})
                sid = pending.get("session_id") or d.get("session_id")
                card["html"] = pending.get("html") or html or ""
                saved = reg.register_card(sid, card)
                card_id = str(saved.get("id") or "")
            except Exception as e:
                log("promote-error " + repr(e))
            reg.remove_pending(tool_use_id)
        save_last_good(d, (pending or {}).get("html") or html)
        if card_id:
            ctx = "CardAns 卡已顯示（ID：%s）。其餘內容可繼續用 show_widget 出卡；卡外只留一句 60 字內文字。" % card_id
        else:
            ctx = "CardAns 卡已顯示。其餘內容可繼續用 show_widget 出卡；卡外只留一句 60 字內文字。"
    else:
        return
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PostToolUse", "additionalContext": ctx}}, ensure_ascii=False))


if __name__ == "__main__":
    main()
