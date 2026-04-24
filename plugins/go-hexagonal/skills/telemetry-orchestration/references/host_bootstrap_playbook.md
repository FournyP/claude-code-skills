# Host Telemetry Bootstrap Playbook (Generic)

Use this playbook to integrate OpenTelemetry orchestration into any hexagonal Go host.

## 1) Where telemetry belongs

Telemetry bootstrap belongs in the host/composition layer:

- `cmd/<service>/main.go` or equivalent entrypoint
- bootstrap/configuration package
- settings package

It should not live in core/domain packages.

## 2) Startup sequence

Use a deterministic order:

1. load configuration
2. build DI/container and logger
3. configure telemetry
4. configure remaining infrastructure (DB, HTTP server, workers)
5. run the host

Why: later infrastructure often emits metrics/traces and expects providers to be ready.

## 3) Shutdown sequence

The current implementation style defers telemetry shutdown directly with `context.Background()`:

1. configure telemetry and capture returned `shutdownTelemetry`
2. `defer shutdownTelemetry(context.Background())`
3. run host

You can evolve to timeout-based shutdown later, but the copy-ready baseline should keep this direct deferred style.

## 4) Settings shape

Recommended minimal settings:

```json
{
  "telemetry": {
    "enabled": true,
    "endpoint": "otel-collector:4317",
    "insecure": true,
    "service_name": "example-service"
  }
}
```

Optional extensions can be added later, but the baseline pattern only requires:

- `enabled`
- `endpoint`
- `insecure`
- `service_name`

## 5) Error handling policy

Prefer fail-fast startup:

- if telemetry is enabled and setup fails, panic/fail startup explicitly
- if telemetry is disabled, continue without creating providers and keep a no-op shutdown function

Keep startup behavior explicit and fail fast if enabled telemetry cannot be configured.

## 6) Boundaries in hexagonal architecture

- Domain/application: no telemetry bootstrap dependencies.
- Adapters: may use OTEL meter/tracer APIs for instrumentation.
- Host: owns wiring of global providers and shutdown lifecycle.

## 7) Production checklist

- TLS enabled by default for OTLP endpoint.
- Service identity attributes are present and stable.
- Propagators configured for distributed tracing.
- Shutdown flushes telemetry on normal termination.
- Startup logs include telemetry enabled/endpoint/mode (without leaking secrets).
