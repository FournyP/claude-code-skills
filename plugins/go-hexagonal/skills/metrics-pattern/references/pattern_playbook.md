# Metrics Pattern Playbook (Generic, Hexagonal Go)

Use this playbook to apply the same metrics implementation style consistently.

## 1) Ownership and boundaries

- Metrics interfaces and implementations live in adapter modules.
- Domain/application core should not construct OTEL instruments.
- Host/bootstrap sets OTEL providers; adapters emit metrics through `otel.GetMeterProvider()`.

## 2) Build one metrics capability per concern

Prefer separate capabilities instead of one mega-interface:

- API request metrics
- DB query metrics
- External HTTP metrics
- Cache metrics
- Worker/pipeline metrics

Each capability gets:

1. an interface file
2. an implementation file
3. DI registration
4. call-site instrumentation

## 3) Interface style

- Include `context.Context`.
- Include `[]attribute.KeyValue`.
- Include explicit outcome fields.
- Use method names matching lifecycle:
  - `Record`
  - `IncActive` / `DecActive`
  - `RecordRead` / `RecordWrite`
  - dedicated counters for pipeline health methods

## 4) Implementation style

Common shape:

1. constructor creates instruments
2. `Record` or other methods emit counters/histograms
3. duration uses `duration.Seconds()` for float histograms
4. errors increment dedicated error counters

Use a component meter name and stable metric names with descriptions.

## 5) Instrumentation at call sites

Common sequence:

1. `start := time.Now()`
2. initialize attrs with stable dimensions
3. perform operation
4. enrich attrs with outcome fields if needed
5. record once using `time.Since(start)`

For in-flight metrics:

1. increment before operation
2. decrement after operation

## 6) Attribute keys commonly used

- HTTP:
  - `http.method`
  - `http.route`
  - `http.status_code`
- DB:
  - `db.operation`
  - `db.model`
- Cache:
  - `cache.operation`
  - `cache.result`
- Pipeline:
  - `queue.name`
  - `pipeline.stage`
  - `chain.id`
  - `block.number`

Avoid high-cardinality values (full URLs with query params, raw IDs, free text payloads).

## 7) DI wiring pattern

Register concrete implementation as interface:

```go
err := container.Provide(
    metrics.NewXMetrics,
    dig.As(new(metrics.XMetricsInterface)),
)
if err != nil {
    panic(err)
}
```

## 8) Optional metrics dependencies

If metrics may be nil in specific helpers:

- check for nil inside the helper function
- skip metric emission only
- do not alter primary functional behavior

## 9) Rollout checklist

- Interface added.
- Concrete implementation added.
- DI mapping added.
- Adapter call sites instrumented.
- Attribute names are stable and low-cardinality.
- Error metrics are emitted explicitly.
- Grafana dashboard panel(s) added or updated in `grafana/dashboards/`.
