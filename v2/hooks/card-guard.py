#!/usr/bin/env python3
"""PreToolUse(show_widget): style/spec guard, card identity, pending queue and card-ref expansion (v3)."""
import base64
import glob
import html as htmlmod
import json
import math
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import card_registry as reg
import viz_router

DATA = os.path.expanduser("~/.minimax")
EXPLAIN = re.compile(r"^(?:\s*[^\n]{0,8})?(?:什麼是|什么是|什麼原理|什么原理|explain what)", re.I)
NO_DIAGRAM = re.compile(r"不用圖|不要圖|不需要圖|no diagram", re.I)
DIAGRAM = re.compile(r"<svg|<canvas|viz-chart|data-mc-chart|THREE\.|vibe-3d", re.I)
REMINDER = re.compile(r"<(system-reminder|plugin-hook-context|untrusted_gen_ui_state)>[\s\S]*?</\1>", re.I)
CSS_LINES = [l for l in open(os.path.join(HERE, "mc-base.css"), encoding="utf-8").read().splitlines() if l.strip()]
BASE_LINK = "jsdelivr.net/gh/ET921/html-ans"
CSS_VERSION = "v3.1.0"
LINK_URL = "https://cdn.jsdelivr.net/gh/ET921/html-ans@" + CSS_VERSION + "/v2/hooks/mc-base.css"
KIT_URL = "https://cdn.jsdelivr.net/gh/ET921/html-ans@" + CSS_VERSION + "/v2/hooks/mc-kit.js"
MANAGED_ATTRS = {"data-mc-card-id", "data-mc-summary", "data-mc-initial", "data-mc-ref-from"}
REF_CLASS_RE = re.compile(r"class\s*=\s*['\"][^'\"]*\bmc-card-ref\b", re.I)


def emit(obj):
    print(json.dumps(obj, ensure_ascii=False))
    sys.exit(0)


def deny(data, reason, logmsg="deny"):
    log(data, logmsg)
    emit({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
          "permissionDecisionReason": reason}})


def needed_css(html):
    used = set(re.findall(r"mc-[a-z0-9-]+", html))
    keep = []
    for line in CSS_LINES:
        sel = line.split("{", 1)[0]
        keys = [c for c in re.findall(r"\.(mc-[a-z0-9-]+)", sel) if c != "mc-root"]
        if not keys:
            keep.append(line)
        elif keys[0] == "mc-tablewrap":
            if "mc-table" in used or "mc-tablewrap" in used:
                keep.append(line)
        elif any(k in used or any(k.startswith(u + "-") for u in used) for k in keys):
            keep.append(line)
    return "\n".join(keep)


def fix_tables(html):
    out = []
    pos = 0
    for m in re.finditer(r"<table\b([^>]*)>[\s\S]*?</table\s*>", html, re.I):
        block = m.group(0)
        if "mc-table" not in m.group(1):
            if re.search(r"class\s*=\s*[\"']", m.group(1)):
                block = re.sub(r"(<table\b[^>]*?class\s*=\s*[\"'])", r"\1mc-table ", block, count=1, flags=re.I)
            else:
                block = re.sub(r"<table\b", '<table class="table table-sm mc-table"', block, count=1, flags=re.I)
        wrapped = re.search(r"""class=["'][^"']*\bmc-tablewrap\b[^"']*["'][^>]*>\s*$""", html[:m.start()])
        out.append(html[pos:m.start()])
        out.append(block if wrapped else '<div class="mc-tablewrap">' + block + "</div>")
        pos = m.end()
    out.append(html[pos:])
    return "".join(out)


def fix_ids(html):
    seen = set()
    changed = []

    def repl(m):
        q, v = m.group(1), m.group(2)
        if v in seen:
            i = 2
            nv = v + "-" + str(i)
            while nv in seen:
                i += 1
                nv = v + "-" + str(i)
            seen.add(nv)
            changed.append(v)
            return "id=" + q + nv + q
        seen.add(v)
        return m.group(0)

    out = re.sub(r"(?<![A-Za-z0-9_-])id\s*=\s*([\"'])([^\"']+)\1", repl, html)
    return out, changed


def looks_truncated(html):
    s = html.rstrip()
    if s.endswith(">") or s.endswith("\x60\x60\x60"):
        pass
    else:
        return True
    for tag in ("div", "table", "section", "label", "svg"):
        opens = len(re.findall(r"<" + tag + r"\b", html))
        closes = len(re.findall(r"</" + tag + r"\s*>", html))
        if opens > closes:
            return True
    return False


def scan_tag_end(src, start):
    i = start
    q = None
    n = len(src)
    while i < n:
        ch = src[i]
        if q:
            if ch == q:
                q = None
        elif ch in "'\"":
            q = ch
        elif ch == ">":
            return i
        i += 1
    return -1


def tag_parts(tag):
    m = re.match(r"<\s*([A-Za-z][A-Za-z0-9-]*)", tag)
    if not m:
        return "", []
    parts = []
    i = m.end()
    n = len(tag)
    while i < n:
        ch = tag[i]
        if ch in " \t\r\n/":
            i += 1
            continue
        if ch == ">":
            break
        a = i
        j = i
        while j < n and not tag[j].isspace() and tag[j] not in "=/>":
            j += 1
        name = tag[a:j]
        i = j
        while i < n and tag[i].isspace():
            i += 1
        if i < n and tag[i] == "=":
            i += 1
            while i < n and tag[i].isspace():
                i += 1
            if i < n and tag[i] in "'\"":
                q = tag[i]
                k = tag.find(q, i + 1)
                if k < 0:
                    k = n - 1
                i = k + 1
            else:
                while i < n and not tag[i].isspace() and tag[i] != ">":
                    i += 1
        parts.append((name, tag[a:i].strip()))
    return m.group(1), parts


def attr_value(raw):
    if "=" not in raw:
        return ""
    val = raw.split("=", 1)[1].strip()
    if len(val) >= 2 and val[0] in "'\"" and val[-1] == val[0]:
        val = val[1:-1]
    return htmlmod.unescape(val)


def attrs_of(parts):
    return {n: attr_value(r) for n, r in parts}


def escape_attr(value):
    return htmlmod.escape(str(value), quote=True)


def find_root_open(src):
    for m in re.finditer(r"<div\b", src, re.I):
        end = scan_tag_end(src, m.start())
        if end < 0:
            continue
        tag = src[m.start():end + 1]
        name, parts = tag_parts(tag)
        ad = attrs_of(parts)
        if "mc-root" in (ad.get("class") or "").split():
            return m.start(), end + 1, name, parts, ad
    return None


def rebuild_tag(name, parts, remove_names, updates):
    kept = []
    for n, raw in parts:
        if n in remove_names or n in updates:
            continue
        kept.append(raw)
    for k, v in updates.items():
        kept.append("%s='%s'" % (k, escape_attr(v)))
    return "<" + name + (" " + " ".join(kept) if kept else "") + ">"


def set_root_attrs(src, updates, remove=()):
    found = find_root_open(src)
    if not found:
        return src, {}
    start, end, name, parts, ad = found
    new_tag = rebuild_tag(name, parts, set(remove), updates)
    return src[:start] + new_tag + src[end:], ad


def find_ref_element(src):
    for m in re.finditer(r"<div\b", src, re.I):
        end = scan_tag_end(src, m.start())
        if end < 0:
            continue
        tag = src[m.start():end + 1]
        name, parts = tag_parts(tag)
        ad = attrs_of(parts)
        if "mc-card-ref" in (ad.get("class") or "").split():
            close = re.search(r"</div\s*>", src[end + 1:], re.I)
            if not close:
                return None, None
            return (m.start(), end + 1 + close.end()), (tag, parts, ad)
    return None, None


def strip_scaffold(rest):
    s = rest.strip()
    changed = True
    while s and changed:
        changed = False
        m = re.match(r"^<link\b[^>]*>", s, re.I | re.S)
        if m and "mc-base.css" in m.group(0):
            s = s[m.end():].strip()
            changed = True
            continue
        m = re.match(r"^<script\b[^>]*>\s*</script\s*>", s, re.I | re.S)
        if m and "mc-kit.js" in m.group(0):
            s = s[m.end():].strip()
            changed = True
            continue
        m = re.match(r"^<script\b[^>]*/>", s, re.I)
        if m and "mc-kit.js" in m.group(0):
            s = s[m.end():].strip()
            changed = True
            continue
    return s


def _div_html_at(src, start, open_end):
    depth = 1
    for m in re.finditer(r"<(/?)div\b", src[open_end:], re.I):
        if m.group(1):
            depth -= 1
            if depth == 0:
                close = src.find(">", open_end + m.end())
                return src[start:close + 1 if close >= 0 else len(src)]
        else:
            depth += 1
    return src[start:]


def _data_v(block):
    vals = []
    for vm in re.finditer(r"\bdata-v\s*=\s*(['\"])(.*?)\1", block, re.S):
        vals.append(htmlmod.unescape(vm.group(2)))
    return vals


def extract_fields(src):
    fields = {}
    for m in re.finditer(r"<input\b", src, re.I):
        end = scan_tag_end(src, m.start())
        if end < 0:
            continue
        _, parts = tag_parts(src[m.start():end + 1])
        ad = attrs_of(parts)
        key = ad.get("data-mc-key")
        if not key:
            continue
        t = (ad.get("type") or "text").lower()
        kind = t if t in ("range", "number", "checkbox", "date", "time", "text") else "text"
        fields[key] = {"kind": kind, "min": ad.get("min"), "max": ad.get("max"), "step": ad.get("step"), "options": []}
    for m in re.finditer(r"<select\b", src, re.I):
        end = scan_tag_end(src, m.start())
        if end < 0:
            continue
        _, parts = tag_parts(src[m.start():end + 1])
        ad = attrs_of(parts)
        key = ad.get("data-mc-key")
        if not key:
            continue
        close = re.search(r"</select\s*>", src[end + 1:], re.I)
        body = src[end + 1:end + 1 + close.start()] if close else ""
        opts = []
        for om in re.finditer(r"<option\b([^>]*)>([\s\S]*?)(?=<option\b|</select\s*>|$)", body, re.I):
            _, oparts = tag_parts("<option " + om.group(1) + ">")
            oad = attrs_of(oparts)
            if "value" in oad:
                opts.append(oad["value"])
            else:
                opts.append(htmlmod.unescape(re.sub(r"<[^>]+>", "", om.group(2))).strip())
        fields[key] = {"kind": "select", "options": opts}
    for m in re.finditer(r"<textarea\b", src, re.I):
        end = scan_tag_end(src, m.start())
        if end < 0:
            continue
        _, parts = tag_parts(src[m.start():end + 1])
        ad = attrs_of(parts)
        key = ad.get("data-mc-key")
        if key:
            fields[key] = {"kind": "text", "options": []}
    for m in re.finditer(r"<div\b", src, re.I):
        end = scan_tag_end(src, m.start())
        if end < 0:
            continue
        _, parts = tag_parts(src[m.start():end + 1])
        ad = attrs_of(parts)
        key = ad.get("data-mc-key")
        if not key:
            continue
        classes = (ad.get("class") or "").split()
        block = _div_html_at(src, m.start(), end + 1)
        if "mc-chips" in classes or "data-mc-chips" in ad:
            fields[key] = {"kind": "chips", "options": _data_v(block)}
        elif "segmented" in classes:
            fields[key] = {"kind": "choice", "options": _data_v(block)}
    return fields


def _num_or_none(value):
    try:
        n = float(value)
        return n if math.isfinite(n) else None
    except (TypeError, ValueError):
        return None


def validate_set(fields, obj):
    if not isinstance(obj, dict):
        return None, "data-mc-set 必須是 JSON 物件（例：{\"rate\":2.5}）。"
    if len(obj) > 32:
        return None, "data-mc-set 最多 32 個鍵。"
    try:
        size = len(json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))
    except (TypeError, ValueError):
        return None, "data-mc-set 不是有效 JSON。"
    if size > 2000:
        return None, "data-mc-set 太大（上限 2000 bytes）。"
    if not fields:
        return None, "此卡沒有可調控制項（data-mc-key），不能用引用更新；請寫完整新卡。"
    out = {}
    for k, v in obj.items():
        if k not in fields:
            avail = "、".join(sorted(fields.keys())[:20])
            return None, "data-mc-set 有未知控制鍵 '%s'。可用鍵：%s" % (k, avail)
        f = fields[k]
        kind = f["kind"]
        if kind == "checkbox":
            if not isinstance(v, bool):
                return None, "%s 是開關，值要 true 或 false。" % k
            out[k] = v
        elif kind in ("range", "number"):
            if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
                return None, "%s 要填數字（收到 %r）。" % (k, v)
            lo = _num_or_none(f.get("min"))
            hi = _num_or_none(f.get("max"))
            if (lo is not None and v < lo) or (hi is not None and v > hi):
                return None, "%s 超出範圍：%s 要介乎 %s–%s。" % (k, v, f.get("min", "-inf"), f.get("max", "+inf"))
            step = _num_or_none(f.get("step"))
            if step and step > 0:
                base = lo if lo is not None else 0
                n = (v - base) / step
                if abs(n - round(n)) > 1e-6:
                    return None, "%s 要對齊 step %s。" % (k, f.get("step"))
            out[k] = v
        elif kind in ("select", "choice"):
            sv = str(v)
            opts = [str(x) for x in f.get("options", [])]
            if opts and sv not in opts:
                return None, "%s 不接受值 %r。可用：%s" % (k, v, "、".join(opts[:20]))
            out[k] = v if isinstance(v, (str, int, float)) and not isinstance(v, bool) else sv
        elif kind == "chips":
            if not isinstance(v, list):
                return None, "%s 是複選 Chips，值要是陣列（例：[\"a\",\"b\"]）。" % k
            opts = [str(x) for x in f.get("options", [])]
            arr = []
            for item in v:
                if isinstance(item, (dict, list, bool)) or item is None:
                    return None, "%s 的陣列只接受純值。" % k
                sv = str(item)
                if opts and sv not in opts:
                    return None, "%s 不接受值 %r。可用：%s" % (k, item, "、".join(opts[:20]))
                if sv in arr:
                    return None, "%s 有重複值 %r。" % (k, item)
                arr.append(sv)
            if opts and len(arr) > len(opts):
                return None, "%s 陣列比選項多。" % k
            out[k] = arr
        else:
            if isinstance(v, str):
                if len(v) > 200 or re.search(r"[\x00-\x1f\x7f]", v):
                    return None, "%s 字串太長或含控制字元（上限 200 字元）。" % k
                out[k] = v
            elif isinstance(v, bool):
                out[k] = v
            elif isinstance(v, (int, float)) and math.isfinite(v):
                out[k] = v
            else:
                return None, "%s 只接受純值（string／number／boolean）。" % k
    return out, None


def first_title(html):
    m = re.search(r"<([a-zA-Z0-9]+)\b[^>]*class\s*=\s*(['\"])[^'\"]*\btext-lg\b[^'\"]*\2[^>]*>([\s\S]*?)</\1>", html, re.I)
    if not m:
        return ""
    txt = re.sub(r"<[^>]+>", "", m.group(3))
    return htmlmod.unescape(re.sub(r"\s+", " ", txt)).strip()[:80]


def resolve_ref(html, session_id, data, notes):
    notes = []
    span, info = find_ref_element(html)
    if not span:
        deny(data, "引用卡格式不正確：找不到 mc-card-ref 的 div。請跟 SKILL 的引用語法。", "deny-ref-format")
    start, end = span
    tag, parts, ad = info
    rest = html[:start] + html[end:]
    leftover = strip_scaffold(rest)
    if leftover:
        deny(data, "引用卡只能有 mc-base.css link、一個 mc-card-ref div 與 mc-kit script，不要混其他 HTML；要改結構請寫完整新卡。", "deny-ref-mixed")
    base_id = (ad.get("data-mc-ref") or "").strip()
    if not base_id:
        deny(data, "引用卡缺少 data-mc-ref（要寫被引用的卡片 ID，例：loan-01）。", "deny-ref-noid")
    if not reg.ID_RE.match(base_id):
        deny(data, "data-mc-ref '%s' 格式不正確（小寫英數與連字號，2–32 字元）。" % base_id, "deny-ref-badid")
    regdata = reg.load_registry(session_id)
    base = regdata["cards"].get(base_id)
    if not base:
        recent = [cid for cid in reversed(regdata["order"][-8:]) if cid in regdata["cards"]]
        avail = "；".join("%s — %s" % (cid, regdata["cards"][cid].get("summary", "")) for cid in recent) or "（目前沒有任何卡片）"
        deny(data, "找不到卡片 ID '%s'。可用：%s" % (base_id, avail), "deny-ref-unknown")
    if base.get("refFrom"):
        deny(data, "卡片 '%s' 本身是引用產生的衍生卡，不能再被引用。請引用原始卡，並在 data-mc-set 一次寫齊所有值。" % base_id, "deny-ref-derived")
    raw_set = ad.get("data-mc-set")
    set_obj = {}
    if raw_set not in (None, ""):
        try:
            set_obj = json.loads(raw_set)
        except ValueError:
            deny(data, "data-mc-set 不是有效 JSON（例：{\"rate\":2.5}）。屬性用單引號包住 JSON 的雙引號。", "deny-ref-json")
    base_html = base.get("html") or ""
    fields = extract_fields(base_html)
    normalized, err = validate_set(fields, set_obj)
    if err:
        deny(data, "data-mc-set 驗證失敗：" + err, "deny-ref-set")
    req_id = (ad.get("data-mc-card-id") or "").strip()
    if req_id:
        if not reg.ID_RE.match(req_id):
            deny(data, "data-mc-card-id '%s' 格式不正確（小寫英數與連字號，2–32 字元）。" % req_id, "deny-ref-badid2")
        if req_id in regdata["cards"]:
            nxt = int(regdata["meta"].get("derived", {}).get(base_id, 0)) + 1
            deny(data, "卡片 ID '%s' 已存在，請用新的 ID（例：%s-r%d）。" % (req_id, base_id, nxt), "deny-ref-dup")
        new_id = req_id
    else:
        new_id = reg.derived_id(regdata, base_id)
        reg.save_registry(session_id, regdata)
    summary = reg.normalize_summary(ad.get("data-mc-summary") or base.get("summary") or ("引用 " + base_id), reg.SUMMARY_MAX)
    initial_json = json.dumps(normalized, ensure_ascii=False, separators=(",", ":"))
    expanded, _ = set_root_attrs(base_html, {
        "data-mc-card-id": new_id,
        "data-mc-summary": summary,
        "data-mc-initial": initial_json,
        "data-mc-ref-from": base_id,
    }, remove=MANAGED_ATTRS)
    meta = {
        "id": new_id,
        "summary": summary,
        "title": base.get("title") or summary[:60],
        "source": base.get("source") or "",
        "keys": list(fields.keys()),
        "initial": normalized,
        "refFrom": base_id,
        "isRef": True,
    }
    notes.append("引用 %s 展開為 %s" % (base_id, new_id))
    if fields and not re.search(r"mcq\.push|bind\s*\(", base_html):
        notes.append("引用只會改控制項初始值；base 卡沒有 kit.bind，文字／數字未必跟住變")
    return expanded, meta, notes


def normalize_identity(out, session_id, card_meta, notes, turn_id, tool_use_id, data):
    found = find_root_open(out)
    if not found:
        return out, card_meta
    start, end, name, parts, ad = found
    if card_meta is not None:
        return out, card_meta
    regdata = reg.load_registry(session_id)
    cid = (ad.get("data-mc-card-id") or "").strip()
    if cid:
        if not reg.ID_RE.match(cid):
            deny(data, "data-mc-card-id '%s' 格式不正確（小寫英數與連字號，2–32 字元）。" % cid, "deny-badid")
        if cid in regdata["cards"]:
            deny(data, "卡片 ID '%s' 已存在；每張新卡用唯一 ID（例：loan-02），或省略讓 hook 分配。" % cid, "deny-dupid")
    else:
        cid = reg.auto_id(regdata, turn_id, tool_use_id)
        reg.save_registry(session_id, regdata)
        notes.append("自動分配卡片 ID：" + cid)
    summary = reg.normalize_summary(ad.get("data-mc-summary") or first_title(out) or ("卡片 " + cid), reg.SUMMARY_MAX)
    out, _ = set_root_attrs(out, {"data-mc-card-id": cid, "data-mc-summary": summary})
    meta = {
        "id": cid,
        "summary": summary,
        "title": first_title(out) or summary[:60],
        "source": ad.get("data-mc-source") or "",
        "keys": list(extract_fields(out).keys()),
        "initial": {},
        "refFrom": None,
        "isRef": False,
    }
    return out, meta


def fix_html(html):
    notes = []
    out = html
    m = re.match(r"^\s*\x60\x60\x60[A-Za-z0-9_-]*\s*\n([\s\S]*?)\n\x60\x60\x60\s*$", out)
    if m:
        out = m.group(1)
        notes.append("移除 Markdown 圍欄")
    new = re.sub(r"html-ans@[0-9A-Za-z.]+/v2/hooks/(mc-base\.css|mc-kit\.js)", lambda m: "html-ans@" + CSS_VERSION + "/v2/hooks/" + m.group(1), out)
    if new != out:
        notes.append("CSS link 版本更新為 " + CSS_VERSION)
        out = new
    new = re.sub(r"<!doctype[^>]*>|</?(?:html|head|body)\b[^>]*>", "", out, flags=re.I)
    if new != out:
        notes.append("移除 html/head/body 外殼")
        out = new
    if re.search(r"<h1[\s>]", out, re.I):
        out = re.sub(r"<h1\b[^>]*>", '<p class="text-lg font-medium">', out, flags=re.I)
        out = re.sub(r"</h1\s*>", "</p>", out, flags=re.I)
        notes.append("h1 改為 text-lg font-medium")

    def strip_fs(m):
        return m.group(1) + re.sub(r"font-size\s*:[^;]*;?", "", m.group(2)) + m.group(3)

    new = re.sub(r'(style\s*=\s*")([^"]*)(")', strip_fs, out, flags=re.I)
    new = re.sub(r"(style\s*=\s*')([^']*)(')", strip_fs, new, flags=re.I)
    if new != out:
        notes.append("移除行內 font-size")
        out = new
    new = fix_tables(out)
    if new != out:
        notes.append("表格補 mc-table 與 mc-tablewrap")
        out = new
    new, dup_ids = fix_ids(out)
    if dup_ids:
        notes.append("重複 id 自動改名：" + "、".join(sorted(set(dup_ids))[:5]))
        out = new
    if not re.search(r"class\s*=\s*[\"'][^\"']*\bmc-root\b", out):
        out = '<div class="mc-root stack">' + out + "</div>"
        notes.append("補最外層 mc-root")
    if "mc-kit.js" not in out:
        out = out + "<script src='" + KIT_URL + "'></script>"
        notes.append("補上 mc-kit.js 載入")
    if 'id="mc-base"' not in out and "mc-base.css" not in out:
        css = needed_css(out)
        if css:
            out = '<style id="mc-base">' + css + "</style>" + out
        notes.append("卡片缺 CSS link,展開檢視會無樣式;請在第一行加 <link rel='stylesheet' href='" + LINK_URL + "'>")
    return out, notes


def user_text_for(data):
    sid = data.get("session_id")
    if not sid:
        return ""
    suffix = "session_" + base64.b64encode(sid.encode()).decode().rstrip("=")
    hits = glob.glob(os.path.join(DATA, "v2", "sessions", "*", "*", "*", "*" + suffix, "messages.jsonl"))
    if not hits:
        return ""
    turn_id = data.get("turn_id")
    first = ""
    last = ""
    try:
        with open(hits[0], encoding="utf-8") as f:
            for line in f:
                try:
                    o = json.loads(line)
                except ValueError:
                    continue
                m = o.get("message") or {}
                if m.get("role") != "user":
                    continue
                c = m.get("content")
                text = c if isinstance(c, str) else " ".join(b.get("text", "") for b in (c or []) if isinstance(b, dict) and b.get("type") == "text")
                text = REMINDER.sub("", text).strip()
                if not text or text.startswith("回覆不符規範"):
                    continue
                if turn_id and o.get("turn_id") == turn_id and not first:
                    first = text
                last = text
    except OSError:
        return ""
    return first or last


def denied_before(key, fname="diagram-denied.txt"):
    d = os.environ.get("MINIMAX_HOOKS_DATA")
    if not d:
        return True
    path = os.path.join(d, fname)
    try:
        seen = set(open(path, encoding="utf-8").read().split())
    except OSError:
        seen = set()
    if key in seen:
        return True
    try:
        os.makedirs(d, exist_ok=True)
        with open(path, "a", encoding="utf-8") as f:
            f.write(key + "\n")
    except OSError:
        return True
    return False


def log(data, note):
    d = os.environ.get("MINIMAX_HOOKS_DATA")
    if not d:
        return
    try:
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "card-guard.log"), "a", encoding="utf-8") as f:
            f.write("keys=%s turn=%s %s\n" % (sorted(data.keys()), data.get("turn_id"), note))
    except OSError:
        pass


def main():
    try:
        data = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return
    inp = data.get("tool_input") or {}
    html = inp.get("html")
    if not isinstance(html, str):
        return
    if not viz_router.is_cardans_html(html):
        log(data, "route=native pass")
        return
    if not html.strip():
        log(data, "deny-empty")
        emit({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
              "permissionDecisionReason": "卡片 html 是空的，這張卡還沒顯示；已顯示的舊卡不受影響。請把完整卡片放進 show_widget 的 html 再送一次。"}})
    session_id = str(data.get("session_id") or "")
    tool_use_id = str(data.get("tool_use_id") or "")
    turn_id = str(data.get("turn_id") or "")
    reg.cleanup_pending()
    notes = []
    card_meta = None
    out = html
    if REF_CLASS_RE.search(out):
        out, card_meta, ref_notes = resolve_ref(out, session_id, data, notes)
        notes.extend(ref_notes)
    out, fix_notes = fix_html(out)
    notes.extend(fix_notes)
    out, card_meta = normalize_identity(out, session_id, card_meta, notes, turn_id, tool_use_id, data)
    user = user_text_for(data)
    key = "%s:%s" % (session_id, data.get("turn_id") or hash(user))
    if looks_truncated(out) and not denied_before(key, "invalid-denied.txt"):
        log(data, "deny-truncated")
        emit({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
              "permissionDecisionReason": "卡片 html 看起來被截斷或有標籤未閉合，這張卡還沒顯示；已顯示的舊卡不受影響。請重送完整 html（可拆成較短卡片）。"}})
    if user and len(user) <= 200 and EXPLAIN.search(user) and not NO_DIAGRAM.search(user) and not DIAGRAM.search(out):
        if not denied_before(key):
            log(data, "deny-no-diagram")
            emit({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
                  "permissionDecisionReason": "講解類問題的卡片要有一幅 SVG 圖解。請讀 mcode-card-style/references/vibe-widget.md，把分步圖加進同一張卡片，再呼叫一次 show_widget。這張卡還沒顯示，不會重複。"}})
    pending_key = tool_use_id or (("turn-" + turn_id) if turn_id else "")
    if pending_key and card_meta is not None:
        try:
            reg.write_pending(pending_key, {
                "session_id": session_id,
                "tool_use_id": tool_use_id,
                "turn_id": turn_id,
                "card": card_meta,
                "html": out,
                "isRef": bool(card_meta.get("isRef")),
                "createdAt": int(time.time()),
            })
        except OSError:
            pass
    log(data, "route=cardans ok notes=%s" % notes)
    if out == html and not notes:
        return
    hso = {"hookEventName": "PreToolUse"}
    if notes:
        hso["additionalContext"] = "card-guard 已自動修正:" + "、".join(notes) + "。"
    if out != html:
        new_input = dict(inp)
        new_input["html"] = out
        hso["updatedInput"] = new_input
    emit({"hookSpecificOutput": hso})


if __name__ == "__main__":
    main()
