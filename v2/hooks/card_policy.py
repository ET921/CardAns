#!/usr/bin/env python3
"""Shared output policy for CardAns + native Live UI fusion.

Checks all assistant text in a turn (not just the last message) against:
1. No substantive text outside cards: outside text must be at most one sentence <= 60 chars.
2. Never emit raw HTML markup in assistant text; HTML belongs in show_widget html param.
3. No loose Markdown lists, tables or headings outside cards.
Exempt when user explicitly asks for plain text.
"""
import base64
import glob
import json
import os
import re

PLAIN = re.compile(r"純文字|纯文本|plain text|不要卡片|不用卡片|no card", re.I)
CODE_FENCE = re.compile(r"```[\s\S]*?```", re.M)
RAW_HTML = re.compile(
    r"(<link\b[^>]*mc-base\.css|<script\b[^>]*mc-kit\.js"
    r"|<\/?(?:div|section|table|thead|tbody|tr|td|th|ul|ol|li|h[1-6]|style|link|script|svg|viz-[a-z-]+)\b[^>]*>)",
    re.I,
)
LIST_OR_HEADING = re.compile(r"(?m)^\s*(?:[-*+\u2022]\s+|\d+[.)\u3001]\s+|#{1,6}\s+)")
MD_TABLE = re.compile(r"(?m)^\s*\|.*\|\s*$")
REMINDER = re.compile(r"<(system-reminder|plugin-hook-context|untrusted_gen_ui_state)>[\s\S]*?</\1>", re.I)
MAX_OUTSIDE_CHARS = 60
DELEGATE_RE = re.compile(r"跨 ?session|跨對話|跨對話|傳送|發送|傳給|傳到|轉發|轉告|委派|交給|send (?:this|it|to|the|my)|tell .*session|ask .*session", re.I)


def transcript_for(data):
    tp = data.get("transcript_path")
    if isinstance(tp, str) and os.path.isfile(tp):
        return tp
    return messages_path(data.get("session_id"))


def messages_path(session_id):
    if not session_id:
        return None
    suffix = "session_" + base64.b64encode(session_id.encode()).decode().rstrip("=")
    hits = glob.glob(os.path.join(os.path.expanduser("~/.minimax"), "v2", "sessions", "*", "*", "*", "*" + suffix, "messages.jsonl"))
    return hits[0] if hits else None


def widget_html_of(call):
    args = call.get("arguments")
    if isinstance(args, str):
        try:
            args = json.loads(args)
        except ValueError:
            args = {}
    return (args.get("html") or "") if isinstance(args, dict) else ""


def inspect_turn(path, turn_id):
    info = {
        "user_text": "",
        "assistant_texts": [],
        "msg_texts": [],
        "send_texts": [],
        "widgets": [],
        "wrap_calls": 0,
        "results": {},
        "widget_order": [],
    }
    if not path or not os.path.isfile(path):
        return info
    target_turn = turn_id
    rows = []
    try:
        with open(path, encoding="utf-8") as f:
            for line in f:
                try:
                    rows.append(json.loads(line))
                except ValueError:
                    continue
    except OSError:
        return info
    if not target_turn:
        for r in reversed(rows):
            m = r.get("message") or {}
            if m.get("role") == "user":
                target_turn = r.get("turn_id")
                break
    for r in rows:
        if r.get("turn_id") != target_turn:
            continue
        m = r.get("message") or {}
        role = m.get("role")
        c = m.get("content")
        if role == "user" and not info["user_text"]:
            s = c if isinstance(c, str) else " ".join(b.get("text", "") for b in (c or []) if isinstance(b, dict))
            s = REMINDER.sub("", s)
            cm = re.search(r"<cross-session-message\b[^>]*>([\s\S]*?)</cross-session-message>", s, re.I)
            if cm:
                s = cm.group(1)
            s = re.sub(r"If this message needs an answer[\s\S]*$", "", s)
            info["user_text"] = s.strip()
        if role == "assistant" and isinstance(c, list):
            per_msg = []
            for b in c:
                if not isinstance(b, dict):
                    continue
                if b.get("type") == "text":
                    t = REMINDER.sub("", b.get("text", "") or "").strip()
                    if t:
                        info["assistant_texts"].append(t)
                        per_msg.append(t)
                elif b.get("type") == "toolCall":
                    if b.get("name") == "show_widget":
                        info["widgets"].append(widget_html_of(b))
                    elif b.get("name") == "wrap_up":
                        info["wrap_calls"] += 1
                    elif b.get("name") == "session_send":
                        sa = b.get("arguments")
                        if isinstance(sa, str):
                            try:
                                sa = json.loads(sa)
                            except ValueError:
                                sa = {}
                        if isinstance(sa, dict) and isinstance(sa.get("content"), str):
                            info["send_texts"].append(sa["content"])
            if per_msg:
                info["msg_texts"].append(" ".join(per_msg))
        elif role == "toolResult" and m.get("toolName") == "show_widget":
            det = m.get("details") or {}
            ok = det.get("ok") is True and not m.get("isError")
            parts = c if isinstance(c, list) else [{"text": str(c)}]
            txt = " ".join(str(p.get("text", "")) for p in parts if isinstance(p, dict))[:300]
            info["results"][m.get("toolCallId")] = (ok, txt)
            info["widget_order"].append(m.get("toolCallId"))
    return info


def evaluate(info):
    """Return (blocked: bool, label: str, message: str, notes: list)."""
    notes = []
    msg = " ".join(info["assistant_texts"]).strip()
    user = info["user_text"]
    plain_requested = bool(PLAIN.search(user))
    ok_widgets = sum(1 for v in info["results"].values() if v[0])
    total_widgets = len(info["widgets"])
    failed_only = total_widgets > 0 and ok_widgets == 0 and len(info["results"]) == total_widgets

    if "<deliver-assets" in msg and len(info["assistant_texts"]) <= 2 and len(msg) < 400:
        pass
    # 1. Raw HTML in assistant text (never acceptable unless user asked for HTML code output)
    send_texts = info.get("send_texts") or []
    send_msg = "\n".join(send_texts).strip()
    body_no_code = CODE_FENCE.sub("", msg + "\n" + send_msg)
    asks_code = bool(re.search(r"HTML|html代碼|html代碼|寫.*HTML|代碼|code|snippet", user, re.I)) and bool(re.search(r"貼|給.*代碼|寫.*HTML|provide.*code|show.*code", user, re.I))
    if RAW_HTML.search(body_no_code) and not asks_code:
        reason = ("不要在回覆文字中貼 HTML 標籤或 CardAns 原始碼。把卡片 HTML 放進 show_widget 工具的 html 參數再呼叫工具；"
                  "若決定不出卡，改用純文字 Markdown 總結（且不可含標籤）。")
        return True, "raw-html", reason, notes + ["卡外含HTML標籤"]

    if plain_requested or "<deliver-assets" in msg:
        return False, "plain-exempt", "", notes

    if send_texts and not DELEGATE_RE.search(user):
        long_send = False
        for t in send_texts:
            sp = re.sub(r"\s+", " ", t).strip()
            if len(sp) > 200 or "\n" in t.strip() or LIST_OR_HEADING.search(t) or MD_TABLE.search(t):
                long_send = True
                break
        if long_send:
            if len(info["widgets"]) == 0:
                reason = ("跨 session 回報不可取代本 session 的卡片回答。請先在同一 session 用 show_widget 完成回覆"
                          "（原生視覺用原生卡，文字整理用 CardAns 卡），再用 session_send 只送一句短摘要（連同 ID 不超過 200 字）與原 session ID／卡 ID。")
                return True, "send-instead-of-card", reason, notes + ["跨session長文"]
            reason = ("跨 session 回報不應重複整份正文。請把 session_send 內容縮成一句短摘要"
                      "（可附原 session ID／卡片 ID），完整正文留在原 session 的卡裡。")
            return True, "send-duplication", reason, notes + ["跨session重複長文"]

    # 2. Format metrics: final segment checked for 1 sentence <=60 chars; earlier segments only flagged for long prose/lists/tables.
    msg_texts = info.get("msg_texts") or ([msg] if msg else [])
    last_seg = msg_texts[-1] if msg_texts else ""
    earlier_bad = False
    for seg in msg_texts[:-1]:
        sp = re.sub(r"\s+", " ", seg).strip()
        if LIST_OR_HEADING.search(seg) or MD_TABLE.search(seg) or len(sp) > 120 or ("\n" in seg.strip() and len(sp) > 60):
            earlier_bad = True
            break

    seg_plain = re.sub(r"\s+", " ", last_seg).strip()
    seg_notes = []
    if LIST_OR_HEADING.search(last_seg):
        seg_notes.append("含清單或標題")
    if "\n" in last_seg.strip():
        seg_notes.append("分成多行")
    sents = [s for s in re.split(r"[。！？!?]+", seg_plain) if s.strip()]
    if len(sents) > 1:
        seg_notes.append("超過一句")
    if len(seg_plain) > MAX_OUTSIDE_CHARS:
        seg_notes.append("超過60字")
    if MD_TABLE.search(last_seg):
        seg_notes.append("含表格")

    if total_widgets == 0:
        all_plain = re.sub(r"\s+", " ", msg).strip()
        if MD_TABLE.search(msg) or LIST_OR_HEADING.search(msg) or len(all_plain) > MAX_OUTSIDE_CHARS or ("\n" in msg.strip() and len(all_plain) > 30):
            notes = seg_notes
            reason = ("本輪未出卡而文字超過一句 60 字（或含清單／表格）。請用 show_widget 把正文、清單、表格放進 CardAns 卡"
                      "（mc-root 包 mc-panel 分段），原生視覺化用純原生卡；完成後卡外最多留一句 60 字內文字。")
            return True, "no-card", reason, notes
        return False, "short-text-ok", "", notes

    if failed_only:
        last = info["results"][info["widget_order"][-1]][1] if info["widget_order"] else ""
        reason = "本輪 show_widget 全部失敗（" + last[:120] + "）。請照錯誤修正後只重送一次 show_widget；修不好才用純文字回答並說明卡片未顯示。"
        return True, "widget-failed", reason, notes

    notes = seg_notes
    if notes:
        reason = ("卡片外文字不符規範（" + "、".join(notes) + "）。把這些段落／清單／表格用 show_widget 放進卡片："
                  "文字與比較表用 CardAns 卡（mc-root＋mc-panel），原生視覺用純原生卡；一輪可以呼叫多張 show_widget。"
                  "所有內容入卡後，卡外只留一句 60 字內總結（或不寫）。")
        return True, "outside-text", reason, notes

    return False, "ok", "", notes


def block_counts_path():
    root = os.environ.get("MINIMAX_HOOKS_DATA") or os.path.expanduser("~/.minimax/v2/hook-data/user")
    return os.path.join(root, "reply-guard-counts.json")


def bump_block_count(session_id, turn_id):
    path = block_counts_path()
    data = {}
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
    except (OSError, ValueError):
        data = {}
    key = "%s:%s" % (session_id or "s", turn_id or "t")
    now_items = list(data.items())[-60:]
    data = dict(now_items)
    data[key] = int(data.get(key, 0)) + 1
    try:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        tmp = path + ".tmp.%d" % os.getpid()
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(data, f)
        os.replace(tmp, path)
    except OSError:
        pass
    return data[key]
