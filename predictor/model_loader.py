"""Model loader — loads and caches the ML model from disk."""

import os
import time
import joblib
from typing import Any

from shared.config import settings


_model_artifact: dict | None = None
_model_mtime: float = 0


def load_model(force: bool = False) -> dict:
    """Load the ML model artifact, with auto-reload on file change."""
    global _model_artifact, _model_mtime

    model_path = settings.MODEL_PATH
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model file not found: {model_path}")

    current_mtime = os.path.getmtime(model_path)
    if _model_artifact is None or force or current_mtime > _model_mtime:
        _model_artifact = joblib.load(model_path)
        _model_mtime = current_mtime
        print(f"Loaded model version: {_model_artifact.get('version', 'unknown')}")

    return _model_artifact


def get_model():
    """Get the cached model, loading if necessary."""
    try:
        return load_model()
    except FileNotFoundError:
        return None
