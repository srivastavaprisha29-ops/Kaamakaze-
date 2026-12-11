import sys,json
from sentence_transformers import SentenceTransformer
import torch
torch.set_num_threads(2)
model=SentenceTransformer(sys.argv[1],device="cpu",local_files_only=True,trust_remote_code=False)
for line in sys.stdin:
    data=json.loads(line)
    vectors=model.encode([data["background"]]+data["candidates"],normalize_embeddings=True,convert_to_numpy=True)
    print(json.dumps((vectors[1:] @ vectors[0]).tolist(),allow_nan=False),flush=True)
