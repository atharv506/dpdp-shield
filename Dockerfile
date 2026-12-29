# The web API in a container. Build: docker build -t dpdp-shield .
# Run: docker run --rm -p 8000:8000 dpdp-shield, then open http://127.0.0.1:8000/docs
FROM python:3.12-slim

WORKDIR /app
COPY pyproject.toml README.md LICENSE ./
COPY src ./src
RUN pip install --no-cache-dir ".[api]"

RUN useradd --no-create-home appuser
USER appuser

# Hosts like Render choose the port through $PORT. Keep one worker: token maps
# live in this process's memory, so a second worker could not restore them.
CMD ["sh", "-c", "exec uvicorn dpdp_shield.api:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
