from sentence_transformers import SentenceTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np
from skills import extract_skills
# Loaded once, when this module is first imported
model = SentenceTransformer("all-MiniLM-L6-v2")


def resume_chunks(text: str, lines_per_chunk: int = 8) -> list[str]:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    return [
        " ".join(lines[i : i + lines_per_chunk])
        for i in range(0, len(lines), lines_per_chunk)
    ]


def semantic_scores(resume_text: str, jobs: list[str], chunked: bool = True):
    """Score each job against the best-matching part of the resume."""
    chunks = (resume_chunks(resume_text) if chunked else []) or [resume_text]
    chunk_vecs = model.encode(chunks, normalize_embeddings=True)
    job_vecs = model.encode(jobs, normalize_embeddings=True)
    return (job_vecs @ chunk_vecs.T).max(axis=1)


def keyword_scores(resume_text: str, jobs: list[str]):
    """TF-IDF cosine similarity: plain keyword overlap."""
    vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), sublinear_tf=True)
    matrix = vec.fit_transform(jobs + [resume_text])
    return cosine_similarity(matrix[-1], matrix[:-1])[0]
def minmax(x):
    x = np.asarray(x, dtype=float)
    span = x.max() - x.min()
    return (x - x.min()) / span if span else np.zeros_like(x)


def skill_coverage(resume_skills: set, jobs: list[str]):
    """Share of each job's recognised skills that the resume has."""
    out = []
    for job in jobs:
        js = set(extract_skills(job))
        out.append(len(js & resume_skills) / len(js) if js else 0.0)
    return np.array(out)


def combined_scores(sem, cov, alpha: float = 0.7):
    return alpha * minmax(sem) + (1 - alpha) * minmax(cov)