FROM node:24-bookworm-slim AS ui
WORKDIR /ui
ENV NEXT_TELEMETRY_DISABLED=1
COPY web/package*.json ./
RUN npm ci
COPY web/app ./app
COPY web/tsconfig.json free/next.config.mjs ./
RUN npm run build

FROM python:3.12-slim
ENV OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY api/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY api/main.py free/portfolio.py ./
COPY --from=ui /ui/out ./out
USER 10001
CMD ["sh","-c","exec uvicorn portfolio:app --host 0.0.0.0 --port ${PORT:-10000} --workers 1"]
