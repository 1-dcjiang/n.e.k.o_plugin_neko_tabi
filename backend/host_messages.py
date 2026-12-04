"""Official push_message adapter; only plugin facts are injected."""

from __future__ import annotations

import inspect
import time
from dataclasses import dataclass
from typing import Any, Mapping

from .memory import TabiMemory


def _field(result: Any, key: str, default: Any = None) -> Any:
    if isinstance(result, Mapping):
        return result.get(key, default)
    return getattr(result, key, default)


@dataclass
class AnnounceConfig:
    enabled: bool = True
    cooldown_s: float = 120.0


class HostMessenger:
    """Send a short context note through the host's official message plane."""

    def __init__(self, config: AnnounceConfig | None = None) -> None:
        self.config = config or AnnounceConfig()

    async def announce(
        self,
        plugin: Any,
        memory: TabiMemory,
        text: str,
        *,
        behavior: str = "read",
        now: float | None = None,
    ) -> dict[str, Any]:
        if not self.config.enabled:
            return {"submitted": False, "reason": "disabled"}
        if not text.strip():
            return {"submitted": False, "reason": "empty"}
        stamp = float(now if now is not None else time.time())
        if memory.last_announce_at and stamp - memory.last_announce_at < self.config.cooldown_s:
            return {"submitted": False, "reason": "cooldown"}
        push = getattr(plugin, "push_message", None)
        if not callable(push):
            return {"submitted": False, "reason": "unavailable"}
        if behavior not in ("read", "respond", "blind"):
            behavior = "read"
        try:
            result = push(
                visibility=[],
                ai_behavior=behavior,
                parts=[{"type": "text", "text": text}],
                source="neko_tabi",
            )
            if inspect.isawaitable(result):
                result = await result
        except Exception as exc:  # noqa: BLE001 - host transport boundary
            logger = getattr(plugin, "logger", None)
            if logger is not None:
                logger.warning("neko_tabi push failed: %s", type(exc).__name__)
            return {"submitted": False, "reason": "exception"}
        submitted = bool(_field(result, "submitted", False))
        if submitted:
            memory.last_announce_at = stamp
            return {"submitted": True}
        reason = str(_field(result, "reason", "unknown"))
        logger = getattr(plugin, "logger", None)
        if logger is not None:
            logger.info("neko_tabi push skipped: %s", reason)
        return {"submitted": False, "reason": reason}
