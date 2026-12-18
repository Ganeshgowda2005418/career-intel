from ranking import semantic_scores, keyword_scores
from relevance import job_evidence, hybrid
from skills import extract_skills
import pymupdf
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from ats import ats_report
app = FastAPI(title="Career Intel ML Service")



class MatchRequest(BaseModel):
    resume_text: str
    jobs: list[str]

class MatchResult(BaseModel):
    index: int
    job: str
    final_score: float      # combined score, used for ranking
    score: float            # semantic score (chunked embeddings)
    keyword_score: float    # TF-IDF score
    matched_skills: list[str]
    missing_skills: list[str]

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/match", response_model=list[MatchResult])
def match(req: MatchRequest):
    sem = semantic_scores(req.resume_text, [job_evidence(job) for job in req.jobs])
    kw = keyword_scores(req.resume_text, req.jobs)
    resume_skills = set(extract_skills(req.resume_text))
    results = []
    for i, job in enumerate(req.jobs):
        job_skills = set(extract_skills(job))
        results.append(
            MatchResult(
                index=i,
                job=job,
                final_score=round(hybrid(sem[i], len(resume_skills & job_skills), len(job_skills)), 3),
                score=round(float(sem[i]), 3),
                keyword_score=round(float(kw[i]), 3),
                matched_skills=sorted(resume_skills & job_skills),
                missing_skills=sorted(job_skills - resume_skills),
            )
        )
    return sorted(results, key=lambda r: r.final_score, reverse=True)

@app.post("/parse")
async def parse_resume(file: UploadFile = File(...)):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    data = await file.read()
    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
    except Exception:
        raise HTTPException(status_code=400, detail="Could not read this PDF")

    text = "\n".join(page.get_text() for page in doc).strip()

    if not text:
        raise HTTPException(
            status_code=422,
            detail="No text found. This may be a scanned PDF.",
        )

    return {
        "pages": len(doc),
        "characters": len(text),
        "skills": extract_skills(text),
        "text": text,
    }

@app.post("/ats")
async def ats_check(file: UploadFile = File(...), job_description: str = Form("")):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    data = await file.read()
    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
    except Exception:
        raise HTTPException(status_code=400, detail="Could not read this PDF")

    text = "\n".join(page.get_text() for page in doc).strip()
    images = sum(len(page.get_images()) for page in doc)
    links = [l["uri"] for page in doc for l in page.get_links() if l.get("uri")]
    return ats_report(text, len(doc), images, links, job_description or None)