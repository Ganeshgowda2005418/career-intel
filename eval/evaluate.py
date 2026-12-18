"""Compare ranking methods against your own labels.

Needs in this folder: jobs.json, labels.json (from label.py), resume.txt (your resume text).
Run:  python evaluate.py
"""
import json
import math
import random
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "ml-service"))  # must come before the next two imports
from ranking import semantic_scores, keyword_scores  # noqa: E402
from skills import extract_skills  # noqa: E402

K_PREC = 5    # precision@5
K_NDCG = 10   # NDCG@10
# ---------- load data ----------
resume = (HERE / "resume.txt").read_text(encoding="utf-8")
jobs_all = json.loads((HERE / "jobs.json").read_text(encoding="utf-8"))
labels = json.loads((HERE / "labels.json").read_text())

jobs = [j for j in jobs_all if str(j["id"]) in labels]
texts = [j["job"] for j in jobs]
rels = [labels[str(j["id"])] for j in jobs]
print(f"{len(jobs)} labelled jobs | good fit (2): {rels.count(2)}, "
      f"partial (1): {rels.count(1)}, not a fit (0): {rels.count(0)}\n")


# ---------- metrics ----------
def precision_at_k(ranked_rels, k, threshold=2):
    return sum(r >= threshold for r in ranked_rels[:k]) / k


def dcg(rs, k):
    return sum(r / math.log2(i + 2) for i, r in enumerate(rs[:k]))


def ndcg_at_k(ranked_rels, k):
    ideal = dcg(sorted(ranked_rels, reverse=True), k)
    return dcg(ranked_rels, k) / ideal if ideal > 0 else 0.0


def evaluate(scores):
    order = np.argsort(-np.asarray(scores), kind="stable")
    ranked = [rels[i] for i in order]
    return precision_at_k(ranked, K_PREC), ndcg_at_k(ranked, K_NDCG), order


# 1-3. Scoring methods (shared with the API through ranking.py)
tfidf_scores = keyword_scores(resume, texts)
emb_scores = semantic_scores(resume, texts, chunked=True)
emb_trunc = semantic_scores(resume, texts, chunked=False)

# 3. Skill coverage: fraction of the job's known skills that you have
resume_skills = set(extract_skills(resume))
skill_scores = []
for t in texts:
    js = set(extract_skills(t))
    skill_scores.append(len(js & resume_skills) / len(js) if js else 0.0)
skill_scores = np.array(skill_scores)


# 4. Combined: alpha * semantic + (1 - alpha) * skill coverage
def minmax(x):
    x = np.asarray(x, dtype=float)
    span = x.max() - x.min()
    return (x - x.min()) / span if span else np.zeros_like(x)


def combined(alpha):
    return alpha * minmax(emb_scores) + (1 - alpha) * minmax(skill_scores)


# 5. Random baseline: average over many shuffles
rng = random.Random(42)
rand_p, rand_n = [], []
for _ in range(2000):
    shuffled = rels[:]
    rng.shuffle(shuffled)
    rand_p.append(precision_at_k(shuffled, K_PREC))
    rand_n.append(ndcg_at_k(shuffled, K_NDCG))

# ---------- report ----------
rows = [
    ("Random (avg of 2000)", float(np.mean(rand_p)), float(np.mean(rand_n))),
]
for name, s in [("TF-IDF", tfidf_scores),
                ("Embeddings (truncated)", emb_trunc),
                ("Embeddings (chunked)", emb_scores),
                ("Skill coverage only", skill_scores)]:
    p, n, _ = evaluate(s)
    rows.append((name, p, n))

print(f"{'Method':<26}{'P@' + str(K_PREC):>8}{'NDCG@' + str(K_NDCG):>10}")
print("-" * 44)
for name, p, n in rows:
    print(f"{name:<26}{p:>8.2f}{n:>10.2f}")

print("\nCombined score, by alpha (1.0 = embeddings only, 0.0 = skills only)")
print(f"{'alpha':<26}{'P@' + str(K_PREC):>8}{'NDCG@' + str(K_NDCG):>10}")
print("-" * 44)
for a in [round(x * 0.1, 1) for x in range(0, 11)]:
    p, n, _ = evaluate(combined(a))
    print(f"{a:<26}{p:>8.2f}{n:>10.2f}")

# ---------- where does embedding ranking go wrong? ----------
_, _, order = evaluate(emb_scores)
print("\nEmbedding top 10 (rank, your label, score, job):")
for rank, i in enumerate(order[:10], 1):
    print(f"{rank:>2}. label={rels[i]}  {emb_scores[i]:.3f}  {texts[i][:70]}")

print("\nGood-fit jobs (label 2) the embeddings ranked outside the top 10:")
missed = [(rank, i) for rank, i in enumerate(order, 1) if rank > 10 and rels[i] == 2]
for rank, i in missed or []:
    print(f"rank {rank:>2}  {emb_scores[i]:.3f}  {texts[i][:70]}")
if not missed:
    print("none")

print("\nNote: with ~40 jobs, differences of 0.05 or less are noise.")
