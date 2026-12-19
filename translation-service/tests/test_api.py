import pytest
from fastapi.testclient import TestClient
from unittest.mock import Mock
from app import main
from app.engine import Engine, EN

pair = dict(source_language=EN, target_language="hin_Deva")


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("TRANSLATION_SERVICE_API_KEY", "test")
    engine = Mock(errors={}, models={"test": True})
    engine.translate.side_effect = lambda texts, *_: ["fixture"] * len(texts)
    monkeypatch.setattr(main, "Engine", lambda: engine)
    with TestClient(main.app, headers={"x-api-key": "test"}) as c:
        yield c


def test_contract(client):
    assert client.get("/health").json()["model_loaded"]
    assert client.post("/translate", json=dict(pair, text="Hi")).json()["translated_text"] == "fixture"
    assert len(client.post("/translate/batch", json=dict(pair, texts=["Hi", "Hello"])).json()["results"]) == 2
    assert client.post("/translate/batch", json=dict(pair, texts=["a"]*9)).status_code == 422
    assert client.post("/translate", headers={"x-api-key": "bad"}, json={}).status_code == 401


@pytest.mark.parametrize("changes", [dict(text=" "), dict(text="x"*1001), dict(source_language="xx"),
                                     dict(target_language="yy")])
def test_validation(client, changes):
    assert client.post("/translate", json=dict(pair, text="hello") | changes).status_code == 422


def test_failure(client):
    main.app.state.engine.translate.side_effect = RuntimeError()
    assert client.post("/translate", json=dict(pair, text="Hi")).status_code == 503
    main.app.state.engine = None
    assert client.get("/health").status_code == 503
    assert client.post("/translate", json=dict(pair, text="Hi")).status_code == 503


def test_pivot_and_protected_values():
    engine = Engine.__new__(Engine)
    engine.direct = Mock(side_effect=lambda texts, *_: [t.upper() for t in texts])
    text = "help MP 14 AB 1234 24.089, 75.078 test@site.in https://example.org 123456 pay_ABC"
    assert engine.translate([text], "kan_Knda", "tam_Taml") == [text.replace("help", "HELP")]
    assert engine.direct.call_count == 2
    assert engine.direct.call_args.args[1] == EN
    with pytest.raises(ValueError):
        engine.translate(["Hi"], EN, "xx")


def test_budget(client):
    for _ in range(120):
        assert client.post("/translate", json=dict(pair, text="Hello")).status_code == 200
    assert client.post("/translate", json=dict(pair, text="Hello")).status_code == 429


def test_cpu_preprocessing():
    from app.processing import Processor
    processor = Processor()
    for code, text in [("tam_Taml", "வணக்கம்"), ("kan_Knda", "ನಮಸ್ಕಾರ")]:
        tagged = processor.preprocess_batch([text], code, EN)[0]
        assert tagged.startswith(code + " " + EN)
        assert processor.postprocess_batch([tagged.split(" ", 2)[2]], code) == [text]


def test_partial_model(client):
    app_engine = main.app.state.engine
    app_engine.errors = {"indic-en": "HTTP_403"}
    app_engine.available.side_effect = lambda src, dst: src == EN
    assert client.get("/health").json()["status"] == "degraded"
    assert client.post("/translate", json=dict(pair, text="Hello")).status_code == 200
    assert client.post("/translate", json=dict(source_language="hin_Deva",
                       target_language=EN, text="नमस्ते")).status_code == 503


def test_romanized():
    from app.processing import normalize_hindi
    assert normalize_hindi("Aa rha hu raste me hi hu") == "आ रहा हूँ रास्ते में ही हूँ"
    assert normalize_hindi("Please come fast.") == "Please come fast."
