"""Download a fixed public model snapshot, then evaluate locally on synthetic data."""
import json
import subprocess
import sys
from pathlib import Path
from huggingface_hub import snapshot_download
from sentence_transformers import SentenceTransformer
import numpy as np
from semantic import evaluate

MODEL = "sentence-transformers/all-MiniLM-L6-v2"
REVISION = "c9745ed1d9f207416be6d2e6f8de32d1f16199bf"
path = snapshot_download(MODEL, revision=REVISION, allow_patterns=["*.json", "*.txt", "*.safetensors", "1_Pooling/*"])
model = SentenceTransformer(path, device="cpu", local_files_only=True, trust_remote_code=False)
vectors = model.encode(["Python programming", "Python programming", "French pastry"], normalize_embeddings=True)
assert vectors.shape == (3, 384)
assert np.isfinite(vectors).all()
assert np.allclose(np.linalg.norm(vectors, axis=1), 1, atol=1e-5)
assert float(vectors[0] @ vectors[1]) > float(vectors[0] @ vectors[2])
fixture = json.loads((Path(__file__).parent / "fixtures/matching-evaluation.json").read_text())
metrics = evaluate(model, fixture["cases"])
assert metrics["cases"] == 12
assert all(0 <= metrics[k] <= 1 for k in ("mrr", "top1"))
result = {"model": MODEL, "revision": REVISION, "provenance": fixture["provenance"], "semantic": metrics}
Path("semantic-results.json").write_text(json.dumps(result, indent=2))
Path("semantic-environment.txt").write_text(subprocess.check_output([sys.executable, "-m", "pip", "freeze"], text=True))
print(json.dumps(result, indent=2))
