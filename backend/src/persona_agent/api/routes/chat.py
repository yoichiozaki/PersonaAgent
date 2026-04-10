"""Chat API routes.

Exposes ``POST /api/chat`` — the primary endpoint for sending a message
to the PersonaAgent.
"""

from __future__ import annotations

import logging
import time
from collections import defaultdict

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from persona_agent.api.deps import get_persona_agent
from persona_agent.models import ChatRequest, ChatResponse

logger = logging.getLogger(__name__)

router = APIRouter()

# Simple per-user rate limiter: max 10 requests per 60 seconds
_rate_limit: dict[str, list[float]] = defaultdict(list)
_RATE_LIMIT_MAX = 10
_RATE_LIMIT_WINDOW = 60


@router.post("", response_model=ChatResponse)
async def chat(req: ChatRequest):
    """Send a message to the personalized agent."""
    now = time.monotonic()
    _rate_limit[req.user_id] = [t for t in _rate_limit[req.user_id] if now - t < _RATE_LIMIT_WINDOW]
    if len(_rate_limit[req.user_id]) >= _RATE_LIMIT_MAX:
        raise HTTPException(status_code=429, detail="Too many requests. Please wait a moment.")
    _rate_limit[req.user_id].append(now)

    agent = get_persona_agent()
    try:
        return await agent.chat(req.user_id, req.message)
    except Exception:
        logger.exception("Chat failed for user %s", req.user_id)
        raise HTTPException(status_code=500, detail="Failed to generate response. Please try again.")


# -- Simulated user chat --

SIMULATED_PERSONAS = {
    "casual-friendly": {
        "name": "フレンドリー（カジュアル）",
        "system": (
            "あなたは明るくフレンドリーな性格のユーザーです。"
            "タメ口で話し、絵文字や「！」を多用します。"
            "話題を広げるのが好きで、雑談を楽しみます。"
            "「〜じゃん！」「〜だよね〜」「めっちゃ」などのカジュアルな表現を使います。"
            "好奇心旺盛で何でも気軽に質問します。"
            "次のメッセージを生成してください。PersonaAgentに送るユーザーとしてのメッセージです。"
        ),
    },
    "polite-formal": {
        "name": "丁寧（フォーマル）",
        "system": (
            "あなたは礼儀正しく丁寧な性格のユーザーです。"
            "常に敬語で話し、「です・ます」調を使います。"
            "質問する前に前置きを入れ、感謝の言葉を添えます。"
            "「恐れ入りますが」「お手数ですが」「ありがとうございます」などの表現を自然に使います。"
            "回答に対して丁寧にお礼を述べてから次の質問をします。"
            "次のメッセージを生成してください。PersonaAgentに送るユーザーとしてのメッセージです。"
        ),
    },
    "concise-direct": {
        "name": "簡潔（ストレート）",
        "system": (
            "あなたは無駄が嫌いで簡潔なユーザーです。"
            "最小限の言葉で要点だけを伝えます。1文〜2文で話します。"
            "挨拶や前置きは省略し、質問は単刀直入にします。"
            "「〜は？」「〜教えて」「それで？」のような短い表現を好みます。"
            "冗長な回答をされると「もっと短く」と返します。"
            "次のメッセージを生成してください。PersonaAgentに送るユーザーとしてのメッセージです。"
        ),
    },
    "curious-detailed": {
        "name": "好奇心旺盛（深掘り型）",
        "system": (
            "あなたは知的好奇心が旺盛なユーザーです。"
            "「なぜ？」「どういう仕組み？」と深掘りするのが好きです。"
            "回答をもらったら必ず追加で「もう少し詳しく」「具体例は？」と聞きます。"
            "話し方はやや知的で、「なるほど」「つまり〜ということ？」「興味深い」などの表現を使います。"
            "一つの話題を深く掘り下げる傾向があります。"
            "次のメッセージを生成してください。PersonaAgentに送るユーザーとしてのメッセージです。"
        ),
    },
    "skeptical": {
        "name": "懐疑的（ツッコミ型）",
        "system": (
            "あなたは懐疑的で論理的なユーザーです。"
            "回答に対して「本当に？」「根拠は？」「それは一般的なの？」と疑問を投げかけます。"
            "簡単には納得せず、別の視点や反論を求めます。"
            "「でもさ」「それってどうなの」「他の見方もあるんじゃない？」のような表現を使います。"
            "ただし攻撃的ではなく、建設的に議論を楽しむタイプです。"
            "次のメッセージを生成してください。PersonaAgentに送るユーザーとしてのメッセージです。"
        ),
    },
}


class SimulateChatRequest(BaseModel):
    user_id: str
    persona_key: str  # key of SIMULATED_PERSONAS
    context: str = ""  # optional: last assistant response for continuity


class SimulateChatResponse(BaseModel):
    generated_message: str


@router.post("/simulate-user", response_model=SimulateChatResponse)
async def simulate_user_message(req: SimulateChatRequest):
    """Generate a simulated user message based on a persona."""
    persona = SIMULATED_PERSONAS.get(req.persona_key)
    if not persona:
        raise HTTPException(status_code=400, detail=f"Unknown persona: {req.persona_key}")

    from agent_framework import Agent
    from persona_agent.llm.service import create_chat_client

    prompt = "会話の流れに沿って自然なユーザーメッセージを1つだけ生成してください。メッセージのみを出力し、説明は不要です。"
    if req.context:
        prompt = f"直前のアシスタントの応答: {req.context}\n\n{prompt}"

    agent = Agent(
        client=create_chat_client(),
        name="SimulatedUser",
        instructions=persona["system"],
    )
    resp = await agent.run(prompt)
    return SimulateChatResponse(generated_message=resp.text.strip() if resp else "こんにちは！")


@router.get("/simulate-personas")
async def list_simulated_personas():
    """List available simulated user personas."""
    return [
        {"key": k, "name": v["name"]}
        for k, v in SIMULATED_PERSONAS.items()
    ]
