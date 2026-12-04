"""JSON state files stored only under the plugin's own data directory."""

from __future__ import annotations

import hashlib
import json
import os
import re
import threading
from pathlib import Path
from typing import Any


def _safe_name(session_id: str) -> str:
    text = re.sub(r"[^A-Za-z0-9_.-]+", "_", str(session_id or "default"))[:96]
    digest = hashlib.sha1(str(session_id or "default").encode("utf-8")).hexdigest()[:8]
    return f"{text or 'default'}-{digest}"


class JsonStateStore:
    """Small atomic JSON store; never touches host memory or host files."""

    def __init__(self, base_dir: Path | str) -> None:
        self.base_dir = Path(base_dir)
        self.base_dir.mkdir(parents=True, exist_ok=True)
        self._lock = threading.RLock()

    def path_for(self, session_id: str) -> Path:
        return self.base_dir / f"{_safe_name(session_id)}.json"

    def load(self, session_id: str, default: dict[str, Any] | None = None) -> dict[str, Any]:
        path = self.path_for(session_id)
        try:
            with self._lock, path.open("r", encoding="utf-8") as handle:
                data = json.load(handle)
            return data if isinstance(data, dict) else dict(default or {})
        except (OSError, ValueError, TypeError):
            return dict(default or {})

    def save(self, session_id: str, data: dict[str, Any]) -> None:
        path = self.path_for(session_id)
        tmp = path.with_suffix(".json.tmp")
        text = json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True)
        with self._lock:
            self.base_dir.mkdir(parents=True, exist_ok=True)
            tmp.write_text(text, encoding="utf-8")
            os.replace(tmp, path)
