"""Select job evidence ahead of employer boilerplate for short-context encoders."""
import re
from skills import extract_skills

def job_evidence(job: str) -> str:
    title, _, body = job.partition("\n")
    parts = re.split(r"\n+|(?<=[.!?])\s+", body)
    def weight(line):
        return len(extract_skills(line)) + 2 * bool(re.search(
            r"\b(requirements|experience|qualifications|proficient|proficiency|technical|stack|build|develop)\b", line, re.I))
    lines = sorted((line.strip() for line in parts if line.strip()), key=weight, reverse=True)
    return (title[:200] + " " + " ".join(lines[:10])).strip()

def hybrid(semantic, matched, required):
    # Two neutral pseudo-observations temper coverage when skill evidence is sparse.
    similarity = max(0., min(1., float(semantic)))
    return similarity + .3 * (matched - required * similarity) / (required + 2)
