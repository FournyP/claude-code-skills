---
name: scaffold-grafana-configuration
description: Scaffold a production-friendly Grafana observability stack with provisioning, dashboards auto-loading, and OTEL ingestion through Alloy into Loki and Mimir. Use this whenever users ask to add Grafana, wire observability dashboards, expose OTLP endpoints, set up local monitoring with Docker Compose, or standardize logs+metrics visualization, even if they do not explicitly ask for a “Grafana scaffold.”
---

# Scaffold Grafana Configuration

Create a reusable observability stack using Grafana + Alloy + Loki + Mimir with declarative provisioning.

## What this skill owns

- Docker Compose wiring for observability services.
- Grafana provisioning for datasources and dashboard file providers.
- Grafana container bootstrap (including runtime port mapping via entrypoint).
- Alloy OTEL pipeline configuration for logs/metrics forwarding.
- Loki and Mimir local single-node configuration for development.

This skill does **not** own project-specific dashboard content. It can scaffold examples and placeholders only.

## Workflow

1. Add observability services to compose:
   - Grafana
   - Alloy collector
   - Loki
   - Mimir
2. Configure Alloy as OTEL ingestion gateway:
   - expose `4317` (gRPC) and `4318` (HTTP)
   - receive OTEL traces/logs/metrics
   - batch/process data
   - forward metrics to Mimir and logs to Loki
3. Provision Grafana declaratively:
   - datasource provisioning (`Prometheus` via Mimir, `Loki`)
   - dashboard provider provisioning from filesystem path
   - mount provisioning and dashboards folders
4. Set Grafana runtime behavior:
   - support cloud/hosted port override through entrypoint script (`PORT` -> `GF_SERVER_HTTP_PORT`)
   - configure admin/anonymous defaults via environment variables
5. Add storage backends:
   - Loki filesystem storage config
   - Mimir filesystem blocks/tsdb config
6. Add example dashboard JSON only as template:
   - simple panel(s) that can be replaced by project-specific dashboards
   - never hardcode project-specific metrics in the skill instructions

## Architecture conventions to preserve

- Use config-as-code (YAML/Alloy) committed in repo.
- Keep services on shared internal compose network.
- Keep persistent volumes for Loki/Mimir data.
- Keep provisioning idempotent and file-based.
- Keep datasource URLs environment-driven where possible.

## Output contract

When applying this skill, generate:

1. `docker-compose` observability service block.
2. Grafana Dockerfile + entrypoint script.
3. Grafana provisioning files (`datasources.yml`, `dashboards.yml`).
4. Alloy config for OTEL ingestion and forwarding.
5. Loki and Mimir config files + Dockerfiles.
6. Example dashboard JSON template.

## Implementation rules

- Keep OTLP endpoints open on Alloy, not on Grafana.
- Use Grafana datasource provisioning instead of manual UI setup.
- Use dashboard provider path loading instead of manual dashboard import.
- Keep service URLs internal to compose network (`http://<service>:<port>`).
- Keep dashboard JSON examples generic and replaceable.

## References

Use copy-ready templates from `assets/`:

- `assets/compose/docker-compose.observability.yml`
- `assets/grafana/*`
- `assets/alloy/*`
- `assets/loki/*`
- `assets/mimir/*`
- `assets/dashboards/example-dashboard.json`
