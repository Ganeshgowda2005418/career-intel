## AI Career Intelligence Platform
React · TypeScript · Express · FastAPI · MongoDB · Sentence Transformers

- Integrated nine employer job boards across Ashby, Greenhouse and Lever with cached searches, India and experience filters, and per-user application tracking.
- Built a resume-based ranking service combining semantic similarity with skill coverage and a simulator that estimates how learning new skills changes the number of roles meeting a 70% coverage threshold.
- Benchmarked resume chunking on 40 labeled job descriptions, improving embedding-based NDCG@10 from 0.85 to 0.92 against a 0.93 TF-IDF baseline.

The benchmark used one resume and synthetic listings in the earlier evaluation. It does not measure the latest hybrid model on live postings.

### After the Compose smoke test and a green GitHub Actions run
- Containerized the React, Express and FastAPI services alongside MongoDB with Docker Compose and automated builds, unit tests and end-to-end checks in GitHub Actions.

Only add deployment language after a hosted instance is live and verified.
