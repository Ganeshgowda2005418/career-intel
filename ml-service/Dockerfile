FROM python:3.11-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 HF_HOME=/home/app/.cache/huggingface
RUN useradd -m app
COPY requirements.txt .
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch && pip install --no-cache-dir -r requirements.txt
USER app
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"
ENV HF_HUB_OFFLINE=1
COPY --chown=app:app main.py ranking.py relevance.py skills.py ats.py ./
CMD ["python","-m","uvicorn","main:app","--host","0.0.0.0","--port","8000"]
