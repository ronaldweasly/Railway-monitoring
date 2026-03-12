"""Advanced AI assistant proxy endpoints."""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
import httpx

from middleware.auth import get_current_user
from models.database import User
from shared.config import settings

router = APIRouter()


class ChatMessage(BaseModel):
    role: str = Field(..., pattern=r"^(user|assistant)$")
    content: str = Field(..., min_length=1, max_length=4000)


class AdvancedAIRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=4000)
    history: list[ChatMessage] = Field(default_factory=list, max_length=50)


class AdvancedAIResponse(BaseModel):
    answer: str
    provider: str
    model: str


@router.post("/assistant", response_model=AdvancedAIResponse)
async def ask_advanced_assistant(
    payload: AdvancedAIRequest,
    _user: User = Depends(get_current_user),
):
    """Proxy advanced out-of-context questions to NVIDIA-hosted LLM."""
    if not settings.NVIDIA_INTEGRATE_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="Advanced AI is not configured on server. Set NVIDIA_INTEGRATE_API_KEY.",
        )

    messages = [
        {
            "role": "system",
            "content": (
                "You are an operations assistant for a railway predictive maintenance dashboard. "
                "Answer clearly and concisely. If the user asks out-of-context/general questions, "
                "still help normally. You have access to the conversation history for context."
            ),
        },
    ]
    # Append conversation history (limit to last 20 turns to stay within token limits)
    for msg in payload.history[-20:]:
        messages.append({"role": msg.role, "content": msg.content})
    messages.append({"role": "user", "content": payload.question})

    request_payload = {
        "model": settings.NVIDIA_INTEGRATE_MODEL,
        "messages": messages,
        "temperature": 0.7,
        "top_p": 1,
        "max_tokens": 900,
        "stream": False,
    }

    try:
        async with httpx.AsyncClient(timeout=40.0) as client:
            response = await client.post(
                f"{settings.NVIDIA_INTEGRATE_BASE_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.NVIDIA_INTEGRATE_API_KEY}",
                    "Content-Type": "application/json",
                },
                json=request_payload,
            )
            response.raise_for_status()
            body = response.json()
    except httpx.HTTPStatusError as exc:
        detail = exc.response.text[:300] if exc.response is not None else "Upstream AI service error"
        raise HTTPException(status_code=502, detail=f"Advanced AI upstream error: {detail}")
    except httpx.HTTPError:
        raise HTTPException(status_code=503, detail="Advanced AI service unavailable")

    try:
        answer = body["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, TypeError, AttributeError):
        raise HTTPException(status_code=502, detail="Invalid response from advanced AI provider")

    if not answer:
        raise HTTPException(status_code=502, detail="Advanced AI returned empty response")

    return AdvancedAIResponse(
        answer=answer,
        provider="nvidia-integrate",
        model=settings.NVIDIA_INTEGRATE_MODEL,
    )
