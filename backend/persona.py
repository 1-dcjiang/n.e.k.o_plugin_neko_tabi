"""Read-only adapter for the host's current catgirl persona.

It reads only ``config/characters*.json`` under a discovered host root. It never
writes host files and never calls the host memory API. Missing files fall back to
a neutral persona so the plugin still runs.
"""

from __future__ import annotations

import json
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Mapping


def _text(value: Any, limit: int = 240) -> str:
    return " ".join(str(value or "").split())[:limit]


def _text_list(value: Any, limit: int = 12) -> list[str]:
    if isinstance(value, str):
        value = [value]
    if not isinstance(value, (list, tuple)):
        return []
    out: list[str] = []
    for item in value:
        text = _text(item, 80)
        if text and text not in out:
            out.append(text)
        if len(out) >= limit:
            break
    return out


@dataclass
class Persona:
    name: str = "喵喵"
    traits: list[str] = field(default_factory=list)
    description: str = ""
    habits: dict[str, Any] = field(default_factory=dict)
    dislikes: list[str] = field(default_factory=list)
    self_call: str = ""
    user_call: str = "主人"
    source: str = "fallback"

    def to_dict(self) -> dict[str, Any]:
        return {
            "name": self.name,
            "traits": list(self.traits),
            "description": self.description,
            "habits": dict(self.habits),
            "dislikes": list(self.dislikes),
            "self_call": self.self_call,
            "user_call": self.user_call,
            "source": self.source,
        }


DEFAULT_PERSONA = Persona()


def candidate_persona_files(plugin_root: Path | str, host_root: Path | str | None = None) -> list[Path]:
    """Return likely host character files, most specific first; no env reads."""
    root = Path(plugin_root).resolve()
    roots: list[Path] = []
    if host_root:
        roots.append(Path(host_root).resolve())
    roots.append(root)
    roots.extend(list(root.parents)[:5])
    for module_name in ("main_server", "main_logic", "launcher", "config"):
        module = sys.modules.get(module_name)
        file = getattr(module, "__file__", None) if module is not None else None
        if file:
            base = Path(str(file)).resolve().parent
            roots.extend([base, base.parent, base.parent.parent])
    try:
        roots.append(Path.cwd())
    except OSError:
        pass

    expanded: list[Path] = []
    for base in roots:
        expanded.extend([base, base / "resources" / "bin"])
    relative = (
        "config/characters/zh-CN.json",
        "config/characters/zh_CN.json",
        "config/characters/en.json",
        "config/characters.json",
    )
    out: list[Path] = []
    seen: set[str] = set()
    for base in expanded:
        for rel in relative:
            path = (base / rel).resolve()
            key = str(path)
            if key not in seen:
                seen.add(key)
                out.append(path)
    return out


def _pick_persona(data: Mapping[str, Any], want: str, current: str) -> Mapping[str, Any] | None:
    cats = data.get("猫娘")
    persona: Any = None
    if isinstance(cats, Mapping):
        persona = cats.get(want) or cats.get(current) or cats.get("default")
        if persona is None:
            persona = next((value for value in cats.values() if isinstance(value, Mapping)), None)
    elif isinstance(cats, list):
        for item in cats:
            if not isinstance(item, Mapping):
                continue
            names = {_text(item.get("昵称")), _text(item.get("name"))}
            if want and want in names or current and current in names:
                persona = item
                break
        if persona is None:
            persona = next((item for item in cats if isinstance(item, Mapping)), None)
    if persona is None and isinstance(data, Mapping):
        for key in (want, current, "default"):
            if key and isinstance(data.get(key), Mapping):
                persona = data[key]
                break
    return persona if isinstance(persona, Mapping) else None


def parse_persona(data: Mapping[str, Any] | None, character_name: str = "", source: str = "") -> Persona | None:
    if not isinstance(data, Mapping):
        return None
    master = data.get("主人") if isinstance(data.get("主人"), Mapping) else {}
    user_call = _text(master.get("昵称"), 40) or "主人"
    current = _text(data.get("当前猫娘"), 80)
    want = _text(character_name, 80)
    persona = _pick_persona(data, want, current)
    if persona is None:
        return None
    habits = persona.get("行为特点") or persona.get("habits") or {}
    if not isinstance(habits, Mapping):
        habits = {}
    return Persona(
        name=_text(persona.get("昵称") or persona.get("name"), 60) or current or "喵喵",
        traits=_text_list(persona.get("核心特质") or persona.get("traits")),
        description=_text(persona.get("一句话台词") or persona.get("description"), 400),
        habits={str(key)[:40]: value for key, value in list(habits.items())[:20]},
        dislikes=_text_list(persona.get("厌恶") or persona.get("dislikes")),
        self_call=_text(persona.get("自称"), 40),
        user_call=user_call,
        source=source,
    )


class PersonaReader:
    """Cached, read-only persona lookup with a safe fallback."""

    def __init__(
        self,
        plugin_root: Path | str,
        *,
        character_name: str = "",
        host_root: Path | str | None = None,
        ttl: float = 5.0,
    ) -> None:
        self.plugin_root = Path(plugin_root)
        self.character_name = _text(character_name, 80)
        self.host_root = host_root
        self.ttl = max(1.0, float(ttl))
        self._signature: tuple[Any, ...] | None = None
        self._stamp = 0.0
        self._persona = DEFAULT_PERSONA

    def _candidates(self) -> list[Path]:
        return candidate_persona_files(self.plugin_root, self.host_root)

    def _current_signature(self) -> tuple[Any, ...] | None:
        for path in self._candidates():
            try:
                stat = path.stat()
                return (str(path), int(stat.st_mtime), stat.st_size, self.character_name)
            except OSError:
                continue
        return None

    def read(self, *, force: bool = False) -> Persona:
        now = time.time()
        signature = self._current_signature()
        if (
            not force
            and signature is not None
            and signature == self._signature
            and now - self._stamp < self.ttl
        ):
            return self._persona

        persona: Persona | None = None
        for path in self._candidates():
            try:
                if not path.is_file():
                    continue
                with path.open("r", encoding="utf-8") as handle:
                    data = json.load(handle)
                persona = parse_persona(data, self.character_name, str(path))
                if persona is not None:
                    break
            except (OSError, ValueError, TypeError):
                continue
        self._signature = signature
        self._stamp = now
        self._persona = persona or DEFAULT_PERSONA
        return self._persona
