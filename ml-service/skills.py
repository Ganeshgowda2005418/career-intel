import re

# canonical name -> aliases that should count as that skill
SKILLS = {
    "Go": ["Golang", "Go programming", "Go language"],
    "C#": ["c#", "c sharp"], ".NET": [".net","dotnet"],
    "Rust": ["rust"], "Ruby": ["ruby"], "Ruby on Rails": ["ruby on rails", "rails"],
    "Kotlin": ["kotlin"], "Swift": ["swift"], "Scala": ["scala"],
    "PHP": ["php"], "Django": ["django"], "Flask": ["flask"],
    "Angular": ["angular", "angularjs"], "Vue.js": ["vue.js","vuejs","vue"],
    "Next.js": ["next.js","nextjs"], "React Native": ["react native"],
    "Tailwind CSS": ["tailwind", "tailwindcss"], "Redux": ["redux"],
    "GraphQL": ["graphql"], "gRPC": ["grpc"], "Microservices": ["microservices","microservice"],
    "Azure": ["azure"], "Google Cloud": ["gcp","google cloud"],
    "Terraform": ["terraform"], "Ansible": ["ansible"], "Jenkins": ["jenkins"],
    "Kafka": ["kafka"], "Spark": ["apache spark","pyspark"], "Airflow": ["airflow"],
    "Snowflake": ["snowflake"], "Tableau": ["tableau"], "Power BI": ["power bi","powerbi"],
    "Elasticsearch": ["elasticsearch"], "NoSQL": ["nosql"], "DynamoDB": ["dynamodb"],
    "Selenium": ["selenium"], "Playwright": ["playwright"], "pytest": ["pytest"],
    "Distributed Systems": ["distributed systems"], "System Design": ["system design"],
    "Algorithms": ["algorithms"], "NLP": ["nlp","natural language processing"],
    "LLMs": ["llm","llms","large language models"], "RAG": ["retrieval augmented generation","rag"],
    "Generative AI": ["generative ai","genai"], "LangChain": ["langchain"],

    "Java": ["java"],
    "Python": ["python"],
    "TypeScript": ["typescript"],
    "JavaScript": ["javascript"],
    "C++": ["c++"],
    "C": ["C"],
    "SQL": ["sql"],
    "Node.js": ["node.js", "nodejs"],
    "Express": ["express.js", "expressjs", "express framework", "node.js/express"],
    "React": ["react.js", "react", "reactjs"],
    "FastAPI": ["fastapi"],
    "REST APIs": ["rest apis", "rest api", "restful"],
    "JWT": ["jwt"],
    "MongoDB": ["mongodb"],
    "MySQL": ["mysql"],
    "SQLite": ["sqlite"],
    "Docker": ["docker"],
    "CI/CD": ["ci/cd","ci cd","continuous integration"],
    "Git": ["git"],
    "GitHub": ["github"],
    "Postman": ["postman"],
    "HTML": ["html5", "html"],
    "CSS": ["css3", "css"],
    "Bootstrap": ["bootstrap"],
    "OOP": ["oop", "object-oriented"],
    "DBMS": ["dbms"],
    "Operating Systems": ["operating systems"],
    "Data Structures": ["data structures"],
    "Deep Learning": ["deep learning"],
    "sentence-transformers": ["sentence-transformers"],
    "GraphRAG": ["graphrag"],
    "VS Code": ["vs code", "vscode", "visual studio code"],
    "Google Colab": ["google colab", "colab"],
    "Jupyter": ["jupyter"],
    "Computer Networks": ["computer networks"],
    "Software Engineering": ["software engineering"],
    "EJS": ["ejs"],
    "Optical Flow": ["optical flow"],
    "Frame Interpolation": ["frame interpolation"],
    "AWS": ["aws", "amazon web services"],
    "Kubernetes": ["kubernetes", "k8s"],
    "PostgreSQL": ["postgresql", "postgres"],
    "Redis": ["redis"],
    "Spring Boot": ["spring boot", "springboot"],
    "Linux": ["linux"],
    "PyTorch": ["pytorch"],
    "TensorFlow": ["tensorflow"],
    "pandas": ["pandas"],
    "NumPy": ["numpy"],
    "scikit-learn": ["scikit-learn", "sklearn"],
    "Statistics": ["statistics"],
    "Machine Learning": ["machine learning","ML"],
    "Agile": ["agile", "scrum"],
}

# Short names that must match exact case, or "c" matches everywhere
CASE_SENSITIVE = {"C"}


def _compile(skill: str, aliases: list[str]) -> re.Pattern:
    flags = 0 if skill in CASE_SENSITIVE else re.IGNORECASE
    alt = "|".join(re.escape(a) for a in sorted(aliases, key=len, reverse=True))
    # Not preceded/followed by letters, digits, +, # (so "Java" won't match inside "JavaScript")
    return re.compile(rf"(?<![A-Za-z0-9+#.])(?:{alt})(?![A-Za-z0-9+#])", flags)


_PATTERNS = {skill: _compile(skill, a) for skill, a in SKILLS.items()}


def extract_skills(text: str) -> list[str]:
    found = {skill for skill, pat in _PATTERNS.items() if pat.search(text)}
    if re.search(r"(?:^|[,/|:]\s*)Go(?=,|/|$|\s+and (?:Java|Python|Rust))", text, re.M):
        found.add("Go")
    if re.search(r"(?:^|[,/|:]\s*)Express(?=[,/|]|$)", text, re.M):
        found.add("Express")
    return sorted(found)