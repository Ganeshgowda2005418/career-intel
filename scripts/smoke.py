"""Exercise the Compose network from inside the ML container."""
import secrets
import httpx
import pymupdf

with httpx.Client(base_url="http://web", timeout=90) as client:
    assert client.get("/").status_code == 200
    assert client.get("/health").json()["ml"]["status"] == "ok"
    assert client.get("/api/opportunities/applications").status_code == 401
    account = client.post("/api/auth/register", json={
        "email": secrets.token_hex(10) + "@example.org", "password": secrets.token_hex(16)
    }).raise_for_status().json()
    client.headers["Authorization"] = "Bearer " + account["token"]
    with pymupdf.open() as doc:
        doc.new_page().insert_text((50, 80), "Python FastAPI MongoDB developer")
        pdf = doc.tobytes()
    parsed = client.post("/api/resume/parse", files={"file": ("sample.pdf", pdf, "application/pdf")})
    assert "FastAPI" in parsed.raise_for_status().json()["skills"]
    assert client.get("/api/resume/latest").raise_for_status().json()["filename"] == "sample.pdf"
    assert client.get("/api/opportunities/applications").json() == []
with httpx.Client(timeout=90) as ml:
    rows = ml.post("http://ml:8000/match", json={
        "resume_text": "Python FastAPI MongoDB developer",
        "jobs": ["Python developer with FastAPI and AWS", "Java developer"]
    }).raise_for_status().json()
    assert len(rows) == 2
    item = next(row for row in rows if row["index"] == 0)
    assert "FastAPI" in item["matched_skills"] and "AWS" in item["missing_skills"]
print("Stack smoke test passed")
