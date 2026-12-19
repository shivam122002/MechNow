FROM python:3.11-slim
WORKDIR /service
ENV PYTHONUNBUFFERED=1 HF_HOME=/service/models
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu "torch>=2.6,<3" && pip install --no-cache-dir -r requirements.txt
COPY app app
COPY languages.json .
RUN useradd --create-home inference && mkdir models && chown inference models
USER inference
CMD ["sh","-c","exec python -m uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
