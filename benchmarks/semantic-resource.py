import sys,json,time,resource
from sentence_transformers import SentenceTransformer
import torch
torch.set_num_threads(2)
start=time.monotonic()
model=SentenceTransformer(sys.argv[1],device="cpu",local_files_only=True,trust_remote_code=False)
load=time.monotonic()-start
samples=[]
for _ in range(5):
    start=time.monotonic()
    vectors=model.encode(["Python SQL programming","Python database development","French pastry baking"],normalize_embeddings=True)
    assert float(vectors[0] @ vectors[1]) > float(vectors[0] @ vectors[2])
    samples.append((time.monotonic()-start)*1000)
print(json.dumps({"loadMs":load*1000,"warmMs":samples,"peakRssKiB":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss}))
