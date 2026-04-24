---
name: telemetry-orchestration
description: Build or refactor OpenTelemetry host/bootstrap orchestration for hexagonal Go services. Use this whenever users ask to enable observability, wire OTEL in service startup, configure exporters/resources/propagators, add graceful telemetry shutdown, or standardize telemetry settings across hosts, even if they do not explicitly ask for “OpenTelemetry orchestration.”
---

# Telemetry Orchestration

Set up OpenTelemetry in the host composition root so domain and application layers stay independent from telemetry bootstrapping concerns.

## What this skill owns

This skill owns **host-level telemetry orchestration**:

- telemetry settings model + validation
- exporter/provider construction
- global OTEL provider/propagator registration
- lifecycle-safe shutdown wiring in `main` (or equivalent host entrypoint)

This skill does **not** own business instrumentation details (those belong to separate metrics/tracing skills).

## Workflow

1. Identify the composition root(s):
   - Locate each host entrypoint (`main.go`, worker launcher, API bootstrap).
   - Confirm where logging, config loading, and DI container wiring happen.
2. Add telemetry settings in configuration:
   - Include `enabled`, `endpoint`, `insecure`, and `service_name` (plus optional fields as needed).
   - Validate required fields only when telemetry is enabled.
   - Keep settings loading centralized with the project’s existing config stack.
3. Implement telemetry bootstrap module:
   - Build OTLP exporters (trace/metric/log) from settings.
   - Build a resource with stable service identity (`service.name`).
   - Create providers (tracer, meter, logger) and set them globally.
   - Configure W3C propagators (`tracecontext`, `baggage`).
4. Return a shutdown function from bootstrap:
   - The shutdown function should stop providers using the caller-provided context.
   - Collect and return shutdown errors instead of silently dropping them.
5. Wire shutdown in host entrypoint:
   - Call telemetry bootstrap during startup.
   - `defer` shutdown with `context.Background()` after startup setup succeeds.
   - Keep telemetry startup errors explicit and fail fast.
6. Keep boundaries clean:
   - Domain/core packages should not know about exporter/provider construction.
   - Adapter modules can use OTEL APIs (tracer/meter) but should not re-bootstrap globals.
7. Verify behavior:
   - Telemetry disabled path starts cleanly.
   - Telemetry enabled path validates required settings.
   - Startup/shutdown order is deterministic.

## Implementation rules

- Keep telemetry bootstrap in host/common configuration layers.
- Use OTLP gRPC exporters for traces, metrics, and logs with a shared endpoint.
- Use secure transport by default; allow insecure mode only via explicit config.
- Set global tracer, meter, logger providers plus W3C tracecontext+baggage propagators.
- Return a no-op shutdown function when telemetry is disabled.
- Never swallow exporter/provider construction errors.

## Minimal output contract

When applying this skill, produce:

1. Telemetry settings struct + constructor that validates config when enabled.
2. Telemetry bootstrap module that resolves settings from DI/container and returns `func(context.Context) error`.
3. Host startup wiring that calls bootstrap and defers shutdown with `context.Background()`.
4. Example configuration snippet for local/dev/prod-like usage.

## References

- Read `references/host_bootstrap_playbook.md` for the end-to-end integration sequence.
- Read `references/generic_go_templates.md` for copy-ready Go templates.

Use those references directly when generating code for a new repository.
