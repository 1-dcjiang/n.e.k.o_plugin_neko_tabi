"""Plugin-owned mood arcs; no host emotion or memory APIs are used."""

from __future__ import annotations

from typing import Any, Mapping

EMOTIONS = ("excitement", "curiosity", "proud", "upset", "sleepy")
EMOTION_LABELS = {
    "excitement": "兴奋",
    "curiosity": "好奇",
    "proud": "得意",
    "upset": "失落",
    "sleepy": "困倦",
    "calm": "平静",
}
DECAY_PER_HOUR = {
    "excitement": 0.6,
    "curiosity": 0.5,
    "proud": 0.45,
    "upset": 0.35,
    "sleepy": 0.3,
}


def _clamp(value: Any, low: float = 0.0, high: float = 1.0) -> float:
    try:
        number = float(value)
    except (TypeError, ValueError):
        number = 0.0
    return max(low, min(high, number))


class Mood:
    """Five lightweight emotion arcs with time-based decay."""

    def __init__(self, values: Mapping[str, Any] | None = None) -> None:
        data = dict(values or {})
        self.values = {key: _clamp(data.get(key, 0.0)) for key in EMOTIONS}

    def trigger(self, emotion: str, intensity: float = 0.5) -> None:
        if emotion in self.values:
            self.values[emotion] = max(self.values[emotion], _clamp(intensity))

    def decay(self, elapsed_seconds: float) -> None:
        hours = max(0.0, float(elapsed_seconds or 0.0)) / 3600.0
        for key, rate in DECAY_PER_HOUR.items():
            self.values[key] = max(0.0, self.values[key] - rate * hours)

    def primary(self) -> str:
        key, value = max(self.values.items(), key=lambda item: item[1])
        return key if value >= 0.15 else "calm"

    def snapshot(self) -> dict[str, float]:
        return {key: round(value, 2) for key, value in self.values.items()}
