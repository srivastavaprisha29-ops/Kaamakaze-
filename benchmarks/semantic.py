"""Opt-in local sentence-transformer evaluation; no profile or job data leaves the machine."""
import argparse
import json
from pathlib import Path
import numpy as np
from sentence_transformers import SentenceTransformer

def evaluate(model, cases):
    reciprocal, top = 0.0, 0
    for case in cases:
        candidates = case["candidates"]
        vectors = model.encode([case["background"]] + [c["description"] for c in candidates], normalize_embeddings=True, convert_to_numpy=True)
        scores = vectors[1:] @ vectors[0]
        if not np.isfinite(scores).all():
            raise ValueError("Nonfinite embedding score")
        order = sorted(range(len(candidates)), key=lambda i: (-float(scores[i]), i))
        rank = next((j for j, i in enumerate(order, 1) if candidates[i]["relevant"]), None)
        if rank:
            reciprocal += 1 / rank
            top += rank == 1
    return {"cases": len(cases), "mrr": reciprocal / len(cases), "top1": top / len(cases)}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model-dir", required=True, type=Path)
    args = parser.parse_args()
    if not args.model_dir.is_dir():
        parser.error("Supply a locally downloaded model directory")
    fixture = json.loads((Path(__file__).parent / "fixtures/matching-evaluation.json").read_text())
    model = SentenceTransformer(str(args.model_dir.resolve()), device="cpu", local_files_only=True, trust_remote_code=False)
    print(json.dumps({"provenance": fixture["provenance"], "model": args.model_dir.name, "semantic": evaluate(model, fixture["cases"])}, indent=2))

if __name__ == "__main__":
    main()
