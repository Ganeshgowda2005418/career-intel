from sentence_transformers import SentenceTransformer, util

model = SentenceTransformer("all-MiniLM-L6-v2")

resume = "Experienced chef specializing in Italian cuisine"

jobs = [
    "Backend engineer: Node.js, Express, Docker, MongoDB",
    "Graphic designer: Photoshop, Illustrator, branding",
    "Python developer building APIs and microservices",
]

resume_vec = model.encode(resume, convert_to_tensor=True)
job_vecs = model.encode(jobs, convert_to_tensor=True)

scores = util.cos_sim(resume_vec, job_vecs)[0]

for job, score in zip(jobs, scores):
    print(f"{score:.3f}  {job}")