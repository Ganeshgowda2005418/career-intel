"""Heuristic ATS-readiness checks.

This is an estimate built from common parsing problems and keyword matching.
It is NOT an official score from any real applicant tracking system.
"""
import re

from skills import extract_skills

EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PHONE = re.compile(r"\+?\d[\d\s\-()]{8,}\d")
BULLET = re.compile(r"^\s*[•▪●\-\*]\s*(.+)")

# section name -> regex that a heading line should match
SECTIONS = {
    "summary": r"summary|objective|profile",
    "skills": r"skills",
    "education": r"education",
    "experience or projects": r"experience|projects|internship",
}

ACTION_VERBS = {
    "built", "developed", "designed", "implemented", "created", "led", "optimised",
    "optimized", "deployed", "automated", "architected", "integrated", "reduced",
    "improved", "containerised", "containerized", "managed", "launched", "analysed",
    "analyzed", "wrote", "tested", "migrated", "engineered", "structured",
    "collaborated", "established", "configured", "delivered", "validated",
}


def _headings(text: str) -> list[str]:
    return [l.strip().lower() for l in text.splitlines() if 0 < len(l.strip()) < 40]
ANY_HEADING = re.compile(
    "|".join(SECTIONS.values()) + r"|additional|achievements|certifications|hackathons",
    re.I,
)


def _project_bullets(text: str) -> list[str]:
    """Bullets under an experience/projects heading; falls back to all bullets."""
    exp = re.compile(r"experience|projects|internship", re.I)
    in_exp, found, scoped, everything = False, False, [], []
    for line in text.splitlines():
        s = line.strip()
        m = BULLET.match(line)
        if m:
            everything.append(m.group(1))
            if in_exp:
                scoped.append(m.group(1))
            continue
        if 0 < len(s) < 40 and (s.isupper() or (len(s.split()) <= 3 and ANY_HEADING.search(s))):
            in_exp = bool(exp.search(s))
            found = found or in_exp
    return scoped if found else everything

def ats_report(text, pages, images, links, job_description=None):
    issues = []
    parts = {}  # name -> (earned, possible)

    # 1. Parseability (25): can a machine read this file at all?
    s = 25
    if len(text) < 500:
        s = 0
        issues.append("Very little text could be extracted. The file may be scanned or image-based.")
    else:
        if pages > 2:
            s -= 5
            issues.append(f"{pages} pages. One to two pages is safer for entry-level resumes.")
        if images > 0:
            s -= 5
            issues.append("Images found. ATS ignore text inside images, graphics and icons.")
        odd = sum(1 for c in text if ord(c) > 127 and c not in "•▪●–—’‘“”…·") / len(text)
        if odd > 0.02:
            s -= 5
            issues.append("Unusual symbols in the extracted text. Check fonts and special characters.")
    parts["parseability"] = (s, 25)

    # 2. Standard sections (20): ATS look for conventional headings
    heads = _headings(text)
    s = 0
    for name, pattern in SECTIONS.items():
        if any(re.search(pattern, h) for h in heads):
            s += 5
        else:
            issues.append(f"No clear '{name}' section heading found.")
    parts["sections"] = (s, 20)

    # 3. Contact details (15). Hyperlinks live in link annotations, not in the text.
    link_text = " ".join(links).lower()
    s = 0
    checks = [
        (5, EMAIL.search(text), "No email address found in the text."),
        (4, PHONE.search(text), "No phone number found in the text."),
        (3, "linkedin.com" in link_text or "linkedin.com" in text.lower(),
         "No LinkedIn URL found. A word like 'LinkedIn' is only a hyperlink, and some parsers drop it."),
        (3, "github.com" in link_text or "github.com" in text.lower(),
         "No GitHub URL found. Consider writing the full URL as visible text."),
    ]
    for pts, ok, msg in checks:
        if ok:
            s += pts
        else:
            issues.append(msg)
    parts["contact"] = (s, 15)

    # 4. Content quality (10): action verbs and numbers in bullets
    bullets = _project_bullets(text)
    if bullets:
        starts = [re.match(r"[A-Za-z]+", b) for b in bullets]
        verb_share = sum(1 for m in starts if m and m.group().lower() in ACTION_VERBS) / len(bullets)
        quant = sum(1 for b in bullets if re.search(r"\d", re.sub(r"\b(?:19|20)\d{2}\b", "", b)))
        quant_share = quant / len(bullets)
        s = 5 * verb_share + 5 * min(1.0, quant_share / 0.3)
        if verb_share < 0.8:
            issues.append("Start every bullet with a strong action verb (Built, Designed, Reduced...).")
        if quant_share < 0.3:
            issues.append(f"Only {quant} of {len(bullets)} bullets contain a number. Add scale, speed or results.")
    else:
        s = 0
        issues.append("No bullet points detected in the experience or projects sections.")
    parts["content"] = (round(s, 1), 10)

    # 5. Keyword match against a job description (30), only when one is given
    matched, missing = [], []
    if job_description and job_description.strip():
        jd = set(extract_skills(job_description))
        mine = set(extract_skills(text))
        if jd:
            matched, missing = sorted(jd & mine), sorted(jd - mine)
            parts["keywords"] = (round(30 * len(matched) / len(jd), 1), 30)
            if missing:
                issues.append("In the job description but not in your resume: " + ", ".join(missing))
        else:
            issues.append("No known skills found in the job description. Add them to skills.py.")

    earned = sum(e for e, _ in parts.values())
    possible = sum(p for _, p in parts.values())
    return {
        "score": round(100 * earned / possible),
        "breakdown": {k: {"earned": e, "possible": p} for k, (e, p) in parts.items()},
        "matched_keywords": matched,
        "missing_keywords": missing,
        "issues": issues,
        "note": "Heuristic estimate, not an official ATS score.",
    }
