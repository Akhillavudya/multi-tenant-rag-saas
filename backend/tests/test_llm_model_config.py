"""The model name comes from config, so a vendor retiring a model is an .env edit.

Regression for the 2026 outage where Groq retired `llama-3.3-70b-versatile` and
Google retired `gemini-2.0-flash`: both names were hard-coded, so every chat
answer failed with 404 model_not_found until the code changed.

These call the builders directly with a hand-made Settings. No network: the
SDK clients are created lazily on the first request, not in the constructor.
"""

import pytest

from app.config import Settings
from app.providers import factory
from app.providers.llm import gemini, groq_llm


def _settings(**overrides: object) -> Settings:
    return Settings(
        _env_file=None,
        gemini_api_key="test-gemini-key",
        groq_api_key="test-groq-key",
        **overrides,
    )


@pytest.mark.parametrize(
    ("builder", "field", "model"),
    [
        (factory._build_gemini, "gemini_model", "gemini-9-ultra"),
        (factory._build_groq, "groq_model", "vendor/some-new-model"),
    ],
)
def test_configured_model_reaches_the_provider(builder, field, model) -> None:
    llm = builder(_settings(**{field: model}))
    assert llm.model == model


@pytest.mark.parametrize(
    ("builder", "default"),
    [
        (factory._build_gemini, gemini.DEFAULT_MODEL),
        (factory._build_groq, groq_llm.DEFAULT_MODEL),
    ],
)
def test_blank_model_falls_back_to_the_module_default(builder, default) -> None:
    llm = builder(_settings())
    assert llm.model == default
