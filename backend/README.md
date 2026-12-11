# Musicverse Python API

FastAPI provides search and chart metadata from YouTube Music through `ytmusicapi`. Playback stays inside the official, visible YouTube IFrame player in the web client. Search and chart responses are cached in process for five minutes.

## Run locally

```powershell
cd backend
docker compose up --build
```

API docs: `http://localhost:8000/docs`; health check: `http://localhost:8000/health`.

The YouTube IFrame player needs a visible viewport of at least 200 × 200 pixels and its native controls must remain available. The YouTube Music metadata client is an unofficial library and may change independently of this project.

For local frontend development, set `NEXT_PUBLIC_API_URL=http://localhost:8000/api` in the root `.env.local`, then restart Next.js. Without that setting, the frontend expects `/api` on the same host as the web app (as in the Kubernetes ingress setup).

## Kubernetes

Build the image with the tag used by the manifest, load/push it to a registry visible to the cluster, then apply:

```powershell
docker build -t musicverse-api:latest .\backend
kubectl apply -f .\k8s\backend.yaml
```

The manifest exposes the API internally through a ClusterIP service and includes an optional NGINX ingress at `musicverse.local`. Adjust the ingress class/host and `CORS_ORIGINS` for your cluster and frontend domain.
