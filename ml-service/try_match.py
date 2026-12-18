import json
import urllib.request

resume_text = """
PROFESSIONAL SUMMARY
MCA student with strong fundamentals in object-oriented programming,
databases, operating systems and software engineering. Built full-stack
applications with React, Node.js and MongoDB, a microservice-based AI platform
deployed with Docker and CI/CD, and deep learning prototypes in Python.

TECHNICAL SKILLS
Java, Python, TypeScript, JavaScript, C++, C, SQL
Node.js, Express.js, FastAPI, REST APIs, JWT, MongoDB, MySQL, SQLite
Docker, CI/CD, Git, GitHub, Postman
React.js, HTML5, CSS3, Bootstrap
"""

jobs = [
    "Associate System Engineer: Java, SQL, Linux, REST APIs, Git, Docker",
    "Full-stack developer: React, TypeScript, Node.js, MongoDB, AWS",
    "Data scientist: Python, PyTorch, pandas, statistics",
]

body = json.dumps({"resume_text": resume_text, "jobs": jobs}).encode()
req = urllib.request.Request(
    "http://127.0.0.1:8000/match",
    data=body,
    headers={"Content-Type": "application/json"},
)

try:
    with urllib.request.urlopen(req) as resp:
        print(json.dumps(json.load(resp), indent=2))
except urllib.error.HTTPError as e:
    print(e.code, e.read().decode())