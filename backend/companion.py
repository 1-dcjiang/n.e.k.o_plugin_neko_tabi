"""Compose host-facing context from plugin facts and the read-only persona."""

from __future__ import annotations

from typing import Any

from .emotion import EMOTION_LABELS
from .memory import REL_STAGE_NAMES, TabiMemory
from .persona import Persona


class Companion:
    """Facts-first companion; the host model writes the actual catgirl lines."""

    def __init__(self, persona: Persona, memory: TabiMemory) -> None:
        self.persona = persona
        self.memory = memory

    def context_for_host(self, event_text: str = "", *, limit: int = 6) -> str:
        facts = self.memory.context_facts(limit)
        stage = REL_STAGE_NAMES[self.memory.relationship_stage()]
        mood_key = self.memory.emotions.primary()
        mood = EMOTION_LABELS.get(mood_key, mood_key)
        needs = self.memory.needs
        clean_event = " ".join(str(event_text).split())[:240]
        parts: list[str] = []
        if facts:
            parts.append("插件记录：" + "；".join(facts))
        if clean_event and clean_event not in facts:
            parts.append("刚刚发生：" + clean_event)
        parts.append(f"关系阶段：{stage}；当前情绪：{mood}")
        parts.append(
            "需求：饱腹{hunger:.0f}、精力{energy:.0f}、心情{mood:.0f}、清洁{hygiene:.0f}、社交{social:.0f}".format(
                **needs,
            )
        )
        head = f"[Nekotabi] 当前角色是{self.persona.name}，称呼主人为{self.persona.user_call}。"
        tail = (
            "请用当前角色口吻自然提及这些插件事实；不要编造未列出的细节，"
            "也不要声称写入了宿主记忆、读取了宿主对话或修改了宿主代码。"
        )
        text = head + "；".join(parts) + "。" + tail
        if len(text) > 900:
            text = text[:897] + "…"
        return text

    def snapshot(self) -> dict[str, Any]:
        data = self.memory.snapshot()
        data["persona"] = self.persona.to_dict()
        return data
