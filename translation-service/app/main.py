import asyncio
import os
import secrets
from collections import deque
from time import monotonic
from contextlib import asynccontextmanager
from typing import Annotated

import psutil
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator
from .engine import Engine, LANGUAGES

load_dotenv()
VERSION = os.getenv("TRANSLATION_MODEL_VERSION", "it2-200m-v1")
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]


class Pair(BaseModel):
    model_config = ConfigDict(extra="forbid")
    source_language: str
    target_language: str

    @field_validator("source_language", "target_language")
    @classmethod
    def valid(cls, code):
        if code not in LANGUAGES:
            raise ValueError("Unsupported language")
        return code


class Single(Pair):
    text: Text


class Batch(Pair):
    texts: list[Text] = Field(min_length=1, max_length=8)


@asynccontextmanager
async def lifespan(app):
    app.state.engine = None
    app.state.lock = asyncio.Lock()
    app.state.requests = deque()
    if os.getenv("TRANSLATION_SERVICE_API_KEY"):
        try:
            app.state.engine = await asyncio.to_thread(Engine)
        except Exception as exc:
            print("Model unavailable:", type(exc).__name__, flush=True)
    yield
    app.state.engine = None


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def secure(request: Request, call_next):
    if request.url.path != "/health":
        key = os.getenv("TRANSLATION_SERVICE_API_KEY", "")
        if not key or not secrets.compare_digest(request.headers.get("x-api-key", "").encode(), key.encode()):
            return JSONResponse({"detail": "Unauthorized"}, 401)
        length = request.headers.get("content-length", "")
        if not length.isdecimal() or len(length) > 6 or int(length) > 65536:
            return JSONResponse({"detail": "Invalid request size"}, 413)
        now = monotonic()
        calls = app.state.requests
        while calls and now - calls[0] >= 60:
            calls.popleft()
        if len(calls) >= 120:
            return JSONResponse({"detail": "Service busy"}, 429)
        calls.append(now)
    return await call_next(request)


@app.middleware("http")
async def trace(request: Request, call_next):
    from datetime import datetime, timezone
    import json
    import uuid
    try:
        identifier = str(uuid.UUID(request.headers.get("x-request-id", "")))
    except ValueError:
        identifier = str(uuid.uuid4())
    try:
        response = await call_next(request)
    except Exception:
        response = JSONResponse({"detail": "Translation unavailable"}, 500)
    response.headers["X-Request-ID"] = identifier
    if response.status_code >= 400:
        print(json.dumps(dict(timestamp=datetime.now(timezone.utc).isoformat(),
                              module="translation", operation=request.method,
                              code="TRANSLATION_ERROR", status=response.status_code,
                              severity="ERROR" if response.status_code >= 500 else "WARN",
                              correlationId=identifier, requestId=identifier)), flush=True)
    return response


@app.exception_handler(RequestValidationError)
async def invalid(request, exc):
    return JSONResponse({"detail": "Check text size and supported language codes"}, 422)


@app.get("/health")
def health():
    engine = app.state.engine
    errors = engine.errors if engine is not None else {}
    ready = engine is not None and not errors
    partial = engine is not None and bool(engine.models)
    status = "healthy" if ready else "degraded" if partial else "unavailable"
    return JSONResponse(dict(status=status, model_loaded=ready, model_errors=errors,
                             device="cpu", supported_languages=list(LANGUAGES), model=VERSION,
                             rss_mb=round(psutil.Process().memory_info().rss / 1048576)), 200 if ready else 503)


async def infer(pair, texts):
    if app.state.engine is None or not app.state.engine.available(pair.source_language, pair.target_language):
        raise HTTPException(503, "Translation unavailable")
    try:
        await asyncio.wait_for(app.state.lock.acquire(), timeout=3)
    except TimeoutError:
        raise HTTPException(429, "Service busy")
    try:
        values = await asyncio.to_thread(app.state.engine.translate, texts,
                                         pair.source_language, pair.target_language)
        if any(not isinstance(value, str) or not value.strip() for value in values):
            raise ValueError("Empty translation")
        return [dict(original_text=t, translated_text=v, source_language=pair.source_language,
                     target_language=pair.target_language, model=VERSION, status="success")
                for t, v in zip(texts, values, strict=True)]
    except Exception as exc:
        print("Inference failed:", pair.source_language, pair.target_language, type(exc).__name__, flush=True)
        raise HTTPException(503, "Translation failed") from None
    finally:
        app.state.lock.release()


@app.post("/translate")
async def translate(body: Single):
    return (await infer(body, [body.text]))[0]


@app.post("/translate/batch")
async def batch(body: Batch):
    return {"results": await infer(body, body.texts)}
