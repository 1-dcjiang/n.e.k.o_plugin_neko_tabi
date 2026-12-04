"""Resolve a stable per-user storage id without reading host memory."""

from __future__ import annotations

import re
import urllib.parse
from typing import Any, Mapping


def _clean(value: Any, fallback: str, limit: int = 120) -> str:
    text = "" if value is None else str(value)
    text = "".join(ch for ch in text if ord(ch) >= 32 and ch not in "\r\n")
    text = re.sub(r"\s+", " ", text).strip()[:limit]
    return text or fallback


def session_storage_id(context: Mapping[str, Any] | None = None, host_context: Any = None) -> str:
    """Return a filename-safe user id; fall back to the single-player bucket."""
    raw = dict(context or {})
    nested = raw.get("host_reply")
    if isinstance(nested, Mapping):
        merged = dict(nested)
        merged.update(raw)
        raw = merged

    user = ""
    for key in ("user_id", "actor_id", "author_id", "sender_id"):
        value = _clean(raw.get(key), "")
        if value:
            user = value
            break
    if not user and host_context is not None:
        for attr in ("user_id", "actor_id", "author_id", "sender_id"):
            value = _clean(getattr(host_context, attr, ""), "")
            if value:
                user = value
                break
    if not user:
        return "default"

    channel = ""
    for key in ("channel", "platform", "source"):
        value = _clean(raw.get(key), "")
        if value:
            channel = value
            break
    if not channel and host_context is not None:
        for attr in ("channel", "platform"):
            value = _clean(getattr(host_context, attr, ""), "")
            if value:
                channel = value
                break
    channel = channel or "local"
    return f"{urllib.parse.quote(channel, safe='')}:{urllib.parse.quote(user, safe='')}"
