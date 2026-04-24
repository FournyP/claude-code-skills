---
name: metrics-pattern
description: Build or refactor OpenTelemetry metrics in hexagonal Go services using adapter-local interfaces + implementations, DI wiring, and explicit instrumentation at middleware/client/repository/service boundaries. Use this whenever users ask to add request metrics, DB/cache/client metrics, pipeline health counters, active in-flight gauges, or generic observability counters/histograms in a ports-and-adapters codebase, even if they do not explicitly ask for a “metrics pattern.”
---

# Metrics Pattern

Implement metrics in adapters with explicit interfaces and concrete OTEL-backed implementations. Keep domain/business logic independent from metrics SDK wiring.

## What this skill owns

- Metrics interface design in adapter modules.
- OTEL meter instrument implementation (`counter`, `histogram`, `up-down counter`).
- Adapter call-site instrumentation (middleware, clients, repositories, worker services).
- DI wiring from concrete implementation to interface.

This skill does **not** own host telemetry bootstrap/orchestration.

## Workflow

1. Pick the adapter boundary to instrument:
   - inbound API middleware/handler
   - outbound DB/cache/external client
   - long-running worker/pipeline service
2. Define a focused interface in that adapter module:
   - include `context.Context`
   - include `[]attribute.KeyValue`
   - include explicit outcome arguments (`statusCode`, `rows`, `hit`, `err`, etc.)
3. Implement concrete metrics with OTEL meter:
   - `meter := otel.GetMeterProvider().Meter("<component_name>")`
   - create instruments in constructor and return `*Struct`
   - record counters/histograms with `metric.WithAttributes(attrs...)`
4. Instrument call sites:
   - capture `start := time.Now()`
   - create stable attrs
   - record final outcome once with `time.Since(start)`
   - add active in-flight `IncActive`/`DecActive` where needed
5. Wire DI:
   - `container.Provide(NewXMetrics, dig.As(new(XMetricsInterface)))`
   - panic/fail fast on DI registration errors
6. Preserve behavior:
   - metrics should not break the primary operation flow
   - keep nil checks at helper/call-site level only when dependency is optional
   - avoid high-cardinality attrs

## Interface and implementation conventions

- Name interfaces with `Interface` suffix (`ApiRequestMetricsInterface`, `DbQueryMetricsInterface` style).
- Keep constructors as `NewXMetrics() *XMetrics`.
- Keep interface methods explicit, not generic key/value blobs.
- Use method sets that match lifecycle shape:
  - request: `IncActive`, `DecActive`, `Record`
  - cache: `RecordRead`, `RecordWrite`
  - db/client/event: `Record(...)`
  - pipeline lifecycle: explicit counters/record methods per event type
- Keep `Record` methods responsible only for metric emission logic.

## Boundary patterns to reproduce

### Inbound API middleware

- Build base attrs from request method early.
- Increment active requests before calling next handler.
- Decrement active requests immediately after handler returns.
- If middleware delegates error handling to framework error handler, preserve that behavior before recording final metrics.
- Resolve route template when available; fallback to raw path.
- Append `http.route` and `http.status_code`, then call `Record`.
- Track server errors from status code threshold (5xx).

### DB repositories

- Use helper to centralize DB query metrics.
- Standard attrs:
  - `db.operation`
  - `db.model`
- Record duration on every attempt.
- Record rows histogram only on success.
- Increment error counter and return early on failure.

### External HTTP clients

- Track method + route attrs.
- Keep `statusCode`/`responseSize` as pointers to support partial-failure paths.
- Count client errors when `err != nil` or status is failure-range for that client implementation.
- Record duration for all outcomes.

### Cache services

- Separate read/write recording methods.
- For reads, split hit and miss counters.
- For both read/write, record operation duration.
- Increment error counter when operation returns an error.

### Worker/pipeline services

- Track processing duration + errors for each operation/event type.
- Use explicit attrs like queue name, stage, chain/network id, block number when relevant.
- Keep health metrics as dedicated methods (`IncEnqueued`, `RecordQueueDepth`, etc.).

## Attribute conventions

Use stable, low-cardinality dimensions:

- HTTP: `http.method`, `http.route`, `http.status_code`
- DB: `db.operation`, `db.model`
- Cache: `cache.operation`, `cache.result`
- Pipelines: `queue.name`, `pipeline.stage`, `chain.id`, `block.number`

Avoid unbounded cardinality (raw IDs, full URLs with query params, free text payloads).

## Hexagonal boundary checklist

- Core domain/application services depend on metrics interfaces only (or on no metrics at all).
- Concrete metrics implementations stay in adapter/infrastructure packages.
- DI container composes interface-to-implementation mapping.
- Middleware/repositories/clients/workers emit metrics at boundaries.

## Grafana dashboard

Every new metric must have a corresponding Grafana dashboard panel. Without visualization, a metric is invisible to operators and might as well not exist.

1. Check `grafana/dashboards/` for an existing dashboard that covers the same concern (e.g., `event-handler-metrics.json` for event handler counters).
2. If one exists, add panels for the new metric to that dashboard.
3. If none exists, create a new `<concern>-metrics.json` dashboard file.
4. Follow the conventions of sibling dashboards: same datasource uid, template variables for filtering, `rate(...)` for counters, `histogram_quantile(...)` for histograms.
5. Validate the JSON before committing (`python3 -c "import json; json.load(open('<path>'))"`).

## Minimal output contract

When applying this skill, produce:

1. Interface file(s) per metrics capability.
2. Concrete OTEL-backed implementation file(s).
3. Adapter call-site instrumentation changes.
4. DI registration mapping constructor to interface.
5. Grafana dashboard panel(s) for the new metric(s).

## Anti-Patterns to Reject

- Putting telemetry SDK calls directly in domain use-case logic.
- Letting adapters depend on concrete metrics types instead of interfaces.
- Using a single catch-all metrics interface for unrelated concerns.
- Recording high-cardinality attributes.

## References

- Read `references/pattern_playbook.md` for the exact boundary-by-boundary rollout checklist.
- Read `references/generic_go_templates.md` for copy-ready Go templates (API, DB, external HTTP, cache, pipeline, DI).
