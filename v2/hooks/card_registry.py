#!/usr/bin/env python3
"""Shared card registry/pending helpers for html-ans v3 (card IDs, summary index, refs)."""
import json
import os
import re
import time

ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,31}$")
CARDS_LIMIT = 50
KEEP_RECENT = 10
PENDING_TTL = 2 * 3600
SUMMARY_MAX = 120


def hooks_data():
    return os.environ.get("MINIMAX_HOOKS_DATA") or os.path.expanduser("~/.minimax/v2/hook-data/user")


def safe_name(value):
    return re.sub(r"[^A-Za-z0-9_-]", "_", str(value or "")) or "unknown"


def cards_dir():
    return os.path.join(hooks_data(), "cards")


def pending_dir():
    return os.path.join(cards_dir(), "pending")


def _ensure_dir(path):
    os.makedirs(path, exist_ok=True)
    try:
        os.chmod(path, 0o700)
    except OSError:
        pass


def _empty():
    return {"version": 2, "meta": {"nextSeq": 1, "derived": {}}, "cards": {}, "order": []}


def registry_path(session_id):
    return os.path.join(cards_dir(), safe_name(session_id) + ".json")


def load_registry(session_id):
    path = registry_path(session_id)
    data = None
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        if not isinstance(data, dict) or not isinstance(data.get("cards"), dict):
            raise ValueError("bad registry shape")
    except FileNotFoundError:
        data = _empty()
    except (OSError, ValueError):
        data = _empty()
    if not isinstance(data.get("version"), int):
        data["version"] = 2
    meta = data.get("meta") if isinstance(data.get("meta"), dict) else {}
    if not isinstance(meta.get("nextSeq"), int) or meta["nextSeq"] < 1:
        meta["nextSeq"] = 1
    if not isinstance(meta.get("derived"), dict):
        meta["derived"] = {}
    data["meta"] = meta
    if not isinstance(data.get("order"), list):
        data["order"] = [k for k in data.get("cards", {})]
    return data


def save_registry(session_id, data):
    path = registry_path(session_id)
    _ensure_dir(cards_dir())
    tmp = "%s.tmp.%d" % (path, os.getpid())
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        os.replace(tmp, path)
        try:
            os.chmod(path, 0o600)
        except OSError:
            pass
    finally:
        try:
            if os.path.exists(tmp):
                os.unlink(tmp)
        except OSError:
            pass


def normalize_summary(text, limit=SUMMARY_MAX):
    s = str(text or "")
    s = re.sub(r"[\x00-\x1f\x7f]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    if len(s) > limit:
        s = s[:limit].rstrip() + "…"
    return s


def allocate_seq(data):
    n = int(data["meta"].get("nextSeq", 1))
    data["meta"]["nextSeq"] = n + 1
    return n


def auto_id(data, turn_id, tool_use_id):
    raw = re.sub(r"[^a-z0-9]", "", str(turn_id or "").lower())
    if raw.startswith("turn"):
        raw = raw[4:]
    if not raw:
        raw = re.sub(r"[^a-z0-9]", "", str(tool_use_id or "").lower())
    if not raw:
        raw = "card"
    suffix = raw[:6]
    while True:
        seq = allocate_seq(data)
        cid = "c-%s-%d" % (suffix, seq)
        if cid not in data["cards"]:
            return cid


def derived_id(data, base_id):
    derived = data["meta"].setdefault("derived", {})
    try:
        n = int(derived.get(base_id, 0))
    except (TypeError, ValueError):
        n = 0
    while True:
        n += 1
        cid = "%s-r%d" % (base_id[:27], n)
        if cid not in data["cards"]:
            derived[base_id] = n
            return cid


def register_card(session_id, card):
    data = load_registry(session_id)
    cid = card.get("id")
    now = int(time.time())
    old = data["cards"].get(cid)
    card = dict(card)
    card["rev"] = int(old.get("rev", 0)) + 1 if old else 1
    card["createdAt"] = int(old.get("createdAt", now)) if old else int(card.get("createdAt") or now)
    card["updatedAt"] = now
    card["summary"] = normalize_summary(card.get("summary"), SUMMARY_MAX)
    data["cards"][cid] = card
    if old:
        try:
            data["order"].remove(cid)
        except ValueError:
            pass
    data["order"].append(cid)
    while len(data["order"]) > CARDS_LIMIT:
        evict = None
        for cand in data["order"]:
            if cand != cid and len(data["cards"]) > KEEP_RECENT:
                evict = cand
                break
        if evict is None:
            break
        data["order"].remove(evict)
        data["cards"].pop(evict, None)
    save_registry(session_id, data)
    return card


def pending_path(tool_use_id):
    return os.path.join(pending_dir(), safe_name(tool_use_id) + ".json")


def write_pending(tool_use_id, obj):
    path = pending_path(tool_use_id)
    _ensure_dir(pending_dir())
    tmp = "%s.tmp.%d" % (path, os.getpid())
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
        os.replace(tmp, path)
    finally:
        try:
            if os.path.exists(tmp):
                os.unlink(tmp)
        except OSError:
            pass


def read_pending(tool_use_id):
    if not tool_use_id:
        return None
    try:
        with open(pending_path(tool_use_id), encoding="utf-8") as f:
            obj = json.load(f)
        return obj if isinstance(obj, dict) else None
    except (OSError, ValueError):
        return None


def remove_pending(tool_use_id):
    if not tool_use_id:
        return
    try:
        os.unlink(pending_path(tool_use_id))
    except OSError:
        pass


def cleanup_pending():
    folder = pending_dir()
    if not os.path.isdir(folder):
        return
    now = time.time()
    for name in os.listdir(folder):
        path = os.path.join(folder, name)
        try:
            if now - os.path.getmtime(path) > PENDING_TTL:
                os.unlink(path)
        except OSError:
            pass
