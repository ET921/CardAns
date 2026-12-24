#!/usr/bin/env python3
"""Lightweight routing helper: CardAns vs native Live UI, decided only by widget HTML markers."""
import re

CARDANS_RE = re.compile(
    r"""<link\b[^>]*\bmc-base\.css"""
    r"""|<script\b[^>]*\bmc-kit\.js"""
    r"""|\bclass\s*=\s*['"][^'"]*\bmc-root\b"""
    r"""|\bclass\s*=\s*['"][^'"]*\bmc-panel\b"""
    r"""|\bdata-mc-[a-z0-9-]+\s*=""",
    re.I,
)


def is_cardans_html(html):
    return bool(html and isinstance(html, str) and CARDANS_RE.search(html))


def route(html):
    return "cardans" if is_cardans_html(html) else "native"
