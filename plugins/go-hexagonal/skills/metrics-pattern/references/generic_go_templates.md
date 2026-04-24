# Generic Go Templates for Metrics Pattern (Hexagonal)

These templates match the expected adapter-local interface + implementation pattern.

## Template 1: API request metrics interface + implementation

```go
package metrics

import (
    "context"
    "time"

    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/attribute"
    "go.opentelemetry.io/otel/metric"
)

type ApiRequestMetricsInterface interface {
    Record(ctx context.Context, attrs []attribute.KeyValue, duration time.Duration, statusCode int)
    IncActive(ctx context.Context, attrs []attribute.KeyValue)
    DecActive(ctx context.Context, attrs []attribute.KeyValue)
}

type ApiRequestMetrics struct {
    requestCounter    metric.Int64Counter
    durationHistogram metric.Float64Histogram
    activeRequests    metric.Int64UpDownCounter
    errorCounter      metric.Int64Counter
}

func NewApiRequestMetrics() *ApiRequestMetrics {
    meter := otel.GetMeterProvider().Meter("service_api")

    requestCounter, _ := meter.Int64Counter("http.server.request.count", metric.WithDescription("Total number of HTTP requests"))
    durationHistogram, _ := meter.Float64Histogram("http.server.request.duration", metric.WithUnit("s"), metric.WithDescription("Duration of HTTP requests"))
    activeRequests, _ := meter.Int64UpDownCounter("http.server.request.active", metric.WithDescription("Number of active HTTP requests"))
    errorCounter, _ := meter.Int64Counter("http.server.request.errors", metric.WithDescription("Total number of HTTP requests resulting in 5xx"))

    return &ApiRequestMetrics{
        requestCounter:    requestCounter,
        durationHistogram: durationHistogram,
        activeRequests:    activeRequests,
        errorCounter:      errorCounter,
    }
}

func (m *ApiRequestMetrics) Record(ctx context.Context, attrs []attribute.KeyValue, duration time.Duration, statusCode int) {
    m.requestCounter.Add(ctx, 1, metric.WithAttributes(attrs...))
    m.durationHistogram.Record(ctx, duration.Seconds(), metric.WithAttributes(attrs...))
    if statusCode >= 500 {
        m.errorCounter.Add(ctx, 1, metric.WithAttributes(attrs...))
    }
}

func (m *ApiRequestMetrics) IncActive(ctx context.Context, attrs []attribute.KeyValue) {
    m.activeRequests.Add(ctx, 1, metric.WithAttributes(attrs...))
}

func (m *ApiRequestMetrics) DecActive(ctx context.Context, attrs []attribute.KeyValue) {
    m.activeRequests.Add(ctx, -1, metric.WithAttributes(attrs...))
}
```

## Template 2: DB metrics interface + implementation

```go
package metrics

import (
    "context"
    "time"

    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/attribute"
    "go.opentelemetry.io/otel/metric"
)

type DbQueryMetricsInterface interface {
    Record(ctx context.Context, attrs []attribute.KeyValue, duration time.Duration, rows int64, err error)
}

type DbQueryMetrics struct {
    queryCounter      metric.Int64Counter
    durationHistogram metric.Float64Histogram
    rowsHistogram     metric.Int64Histogram
    errorCounter      metric.Int64Counter
}

func NewDbQueryMetrics() *DbQueryMetrics {
    meter := otel.GetMeterProvider().Meter("service_db")

    queryCounter, _ := meter.Int64Counter("db.query.count", metric.WithDescription("Total number of database queries"))
    durationHistogram, _ := meter.Float64Histogram("db.query.duration", metric.WithUnit("s"), metric.WithDescription("Duration of database queries"))
    rowsHistogram, _ := meter.Int64Histogram("db.query.rows", metric.WithUnit("rows"), metric.WithDescription("Number of rows returned by database queries"))
    errorCounter, _ := meter.Int64Counter("db.query.errors", metric.WithDescription("Total number of database query errors"))

    return &DbQueryMetrics{
        queryCounter:      queryCounter,
        durationHistogram: durationHistogram,
        rowsHistogram:     rowsHistogram,
        errorCounter:      errorCounter,
    }
}

func (m *DbQueryMetrics) Record(ctx context.Context, attrs []attribute.KeyValue, duration time.Duration, rows int64, err error) {
    m.queryCounter.Add(ctx, 1, metric.WithAttributes(attrs...))
    m.durationHistogram.Record(ctx, duration.Seconds(), metric.WithAttributes(attrs...))
    if err != nil {
        m.errorCounter.Add(ctx, 1, metric.WithAttributes(attrs...))
        return
    }
    m.rowsHistogram.Record(ctx, rows, metric.WithAttributes(attrs...))
}
```

## Template 3: API middleware instrumentation

```go
package middlewares

import (
    "time"

    "your/module/path/metrics"
    "github.com/gofiber/fiber/v2"
    "go.opentelemetry.io/otel/attribute"
)

type ApiRequestMetricsMiddleware struct {
    metrics metrics.ApiRequestMetricsInterface
}

func NewApiRequestMetricsMiddleware(metrics metrics.ApiRequestMetricsInterface) *ApiRequestMetricsMiddleware {
    return &ApiRequestMetricsMiddleware{metrics: metrics}
}

func (m *ApiRequestMetricsMiddleware) Handle(ctx *fiber.Ctx) error {
    start := time.Now()

    attrs := []attribute.KeyValue{
        attribute.String("http.method", ctx.Method()),
    }

    userCtx := ctx.UserContext()
    m.metrics.IncActive(userCtx, attrs)
    err := ctx.Next()
    m.metrics.DecActive(userCtx, attrs)
    if err != nil {
        _ = ctx.App().ErrorHandler(ctx, err)
        err = nil
    }

    route := ctx.Path()
    if ctx.Route() != nil && ctx.Route().Path != "" {
        route = ctx.Route().Path
    }
    attrs = append(attrs, attribute.String("http.route", route))

    statusCode := ctx.Response().StatusCode()
    attrs = append(attrs, attribute.Int("http.status_code", statusCode))

    m.metrics.Record(userCtx, attrs, time.Since(start), statusCode)
    return err
}
```

## Template 4: External HTTP client metrics interface + implementation

```go
package metrics

import (
    "context"
    "time"

    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/attribute"
    "go.opentelemetry.io/otel/metric"
)

type ExternalHttpMetricsInterface interface {
    Record(ctx context.Context, attrs []attribute.KeyValue, duration time.Duration, responseSize *int64, statusCode *int, err error)
}

type ExternalHttpMetrics struct {
    requestCounter        metric.Int64Counter
    durationHistogram     metric.Float64Histogram
    responseSizeHistogram metric.Int64Histogram
    errorCounter          metric.Int64Counter
}

func NewExternalHttpMetrics() *ExternalHttpMetrics {
    meter := otel.GetMeterProvider().Meter("service_external_http")

    requestCounter, _ := meter.Int64Counter("http.client.request.count", metric.WithDescription("Total number of external HTTP requests"))
    durationHistogram, _ := meter.Float64Histogram("http.client.request.duration", metric.WithUnit("s"), metric.WithDescription("Duration of external HTTP requests"))
    responseSizeHistogram, _ := meter.Int64Histogram("http.client.response.size", metric.WithUnit("By"), metric.WithDescription("Response size of external HTTP requests"))
    errorCounter, _ := meter.Int64Counter("http.client.request.errors", metric.WithDescription("Total number of external HTTP request errors"))

    return &ExternalHttpMetrics{
        requestCounter:        requestCounter,
        durationHistogram:     durationHistogram,
        responseSizeHistogram: responseSizeHistogram,
        errorCounter:          errorCounter,
    }
}

func (m *ExternalHttpMetrics) Record(ctx context.Context, attrs []attribute.KeyValue, duration time.Duration, responseSize *int64, statusCode *int, err error) {
    m.requestCounter.Add(ctx, 1, metric.WithAttributes(attrs...))
    m.durationHistogram.Record(ctx, duration.Seconds(), metric.WithAttributes(attrs...))

    if responseSize != nil {
        m.responseSizeHistogram.Record(ctx, *responseSize, metric.WithAttributes(attrs...))
    }

    if err != nil || (statusCode != nil && *statusCode >= 400) {
        m.errorCounter.Add(ctx, 1, metric.WithAttributes(attrs...))
    }
}
```

## Template 5: DB repository helper instrumentation

```go
func (r *Repository) recordQueryMetrics(operation string, rows int64, err error, start time.Time) {
    if r.metrics == nil {
        return
    }

    attrs := []attribute.KeyValue{
        attribute.String("db.operation", operation),
        attribute.String("db.model", r.tableName),
    }

    r.metrics.Record(context.Background(), attrs, time.Since(start), rows, err)
}
```

## Template 6: Cache metrics interface + implementation

```go
package metrics

import (
    "context"
    "time"

    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/attribute"
    "go.opentelemetry.io/otel/metric"
)

type CacheMetricsInterface interface {
    RecordRead(ctx context.Context, attrs []attribute.KeyValue, duration time.Duration, hit bool, err error)
    RecordWrite(ctx context.Context, attrs []attribute.KeyValue, duration time.Duration, err error)
}

type CacheMetrics struct {
    readHitCounter     metric.Int64Counter
    readMissCounter    metric.Int64Counter
    operationHistogram metric.Float64Histogram
    errorCounter       metric.Int64Counter
}

func NewCacheMetrics() *CacheMetrics {
    meter := otel.GetMeterProvider().Meter("service_cache")

    readHitCounter, _ := meter.Int64Counter("cache.read.hit.count", metric.WithDescription("Total number of cache read hits"))
    readMissCounter, _ := meter.Int64Counter("cache.read.miss.count", metric.WithDescription("Total number of cache read misses"))
    operationHistogram, _ := meter.Float64Histogram("cache.operation.duration", metric.WithUnit("s"), metric.WithDescription("Duration of cache operations"))
    errorCounter, _ := meter.Int64Counter("cache.operation.errors", metric.WithDescription("Total number of cache operation errors"))

    return &CacheMetrics{
        readHitCounter:     readHitCounter,
        readMissCounter:    readMissCounter,
        operationHistogram: operationHistogram,
        errorCounter:       errorCounter,
    }
}

func (m *CacheMetrics) RecordRead(ctx context.Context, attrs []attribute.KeyValue, duration time.Duration, hit bool, err error) {
    if hit {
        m.readHitCounter.Add(ctx, 1, metric.WithAttributes(attrs...))
    } else {
        m.readMissCounter.Add(ctx, 1, metric.WithAttributes(attrs...))
    }

    m.operationHistogram.Record(ctx, duration.Seconds(), metric.WithAttributes(attrs...))
    if err != nil {
        m.errorCounter.Add(ctx, 1, metric.WithAttributes(attrs...))
    }
}

func (m *CacheMetrics) RecordWrite(ctx context.Context, attrs []attribute.KeyValue, duration time.Duration, err error) {
    m.operationHistogram.Record(ctx, duration.Seconds(), metric.WithAttributes(attrs...))
    if err != nil {
        m.errorCounter.Add(ctx, 1, metric.WithAttributes(attrs...))
    }
}
```

## Template 7: Pipeline health metrics interface + implementation

```go
package metrics

import (
    "context"

    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/attribute"
    "go.opentelemetry.io/otel/metric"
)

type PipelineHealthMetricsInterface interface {
    RecordQueueDepth(ctx context.Context, attrs []attribute.KeyValue, depth int64)
    IncEnqueued(ctx context.Context, attrs []attribute.KeyValue, count int64)
    IncDequeued(ctx context.Context, attrs []attribute.KeyValue, count int64)
    RecordBlockLag(ctx context.Context, attrs []attribute.KeyValue, lag int64)
    IncFailures(ctx context.Context, attrs []attribute.KeyValue, count int64)
}

type PipelineHealthMetrics struct {
    queueDepthHistogram metric.Int64Histogram
    enqueueCounter      metric.Int64Counter
    dequeueCounter      metric.Int64Counter
    blockLagHistogram   metric.Int64Histogram
    failureCounter      metric.Int64Counter
}

func NewPipelineHealthMetrics() *PipelineHealthMetrics {
    meter := otel.GetMeterProvider().Meter("service_pipeline")

    queueDepthHistogram, _ := meter.Int64Histogram("pipeline.queue.depth", metric.WithUnit("items"), metric.WithDescription("Current pipeline queue depth"))
    enqueueCounter, _ := meter.Int64Counter("pipeline.enqueue.count", metric.WithDescription("Total number of items enqueued"))
    dequeueCounter, _ := meter.Int64Counter("pipeline.dequeue.count", metric.WithDescription("Total number of items dequeued"))
    blockLagHistogram, _ := meter.Int64Histogram("pipeline.block.lag", metric.WithUnit("blocks"), metric.WithDescription("Lag between current head and sync start"))
    failureCounter, _ := meter.Int64Counter("pipeline.failures", metric.WithDescription("Total number of pipeline failures"))

    return &PipelineHealthMetrics{
        queueDepthHistogram: queueDepthHistogram,
        enqueueCounter:      enqueueCounter,
        dequeueCounter:      dequeueCounter,
        blockLagHistogram:   blockLagHistogram,
        failureCounter:      failureCounter,
    }
}

func (m *PipelineHealthMetrics) RecordQueueDepth(ctx context.Context, attrs []attribute.KeyValue, depth int64) {
    m.queueDepthHistogram.Record(ctx, depth, metric.WithAttributes(attrs...))
}

func (m *PipelineHealthMetrics) IncEnqueued(ctx context.Context, attrs []attribute.KeyValue, count int64) {
    m.enqueueCounter.Add(ctx, count, metric.WithAttributes(attrs...))
}

func (m *PipelineHealthMetrics) IncDequeued(ctx context.Context, attrs []attribute.KeyValue, count int64) {
    m.dequeueCounter.Add(ctx, count, metric.WithAttributes(attrs...))
}

func (m *PipelineHealthMetrics) RecordBlockLag(ctx context.Context, attrs []attribute.KeyValue, lag int64) {
    m.blockLagHistogram.Record(ctx, lag, metric.WithAttributes(attrs...))
}

func (m *PipelineHealthMetrics) IncFailures(ctx context.Context, attrs []attribute.KeyValue, count int64) {
    m.failureCounter.Add(ctx, count, metric.WithAttributes(attrs...))
}
```

## Template 8: Event processing metrics interface + implementation

```go
package metrics

import (
    "context"
    "time"

    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/attribute"
    "go.opentelemetry.io/otel/metric"
)

type EventProcessingMetricsInterface interface {
    Record(ctx context.Context, attrs []attribute.KeyValue, duration time.Duration, err error)
}

type EventProcessingMetrics struct {
    processedCounter  metric.Int64Counter
    durationHistogram metric.Float64Histogram
    errorCounter      metric.Int64Counter
}

func NewEventProcessingMetrics() *EventProcessingMetrics {
    meter := otel.GetMeterProvider().Meter("service_worker")

    processedCounter, _ := meter.Int64Counter("worker.event.processed", metric.WithUnit("events"), metric.WithDescription("Total number of events processed"))
    durationHistogram, _ := meter.Float64Histogram("worker.event.duration", metric.WithUnit("s"), metric.WithDescription("Duration of event processing"))
    errorCounter, _ := meter.Int64Counter("worker.event.errors", metric.WithDescription("Total number of event processing errors"))

    return &EventProcessingMetrics{
        processedCounter:  processedCounter,
        durationHistogram: durationHistogram,
        errorCounter:      errorCounter,
    }
}

func (m *EventProcessingMetrics) Record(ctx context.Context, attrs []attribute.KeyValue, duration time.Duration, err error) {
    m.processedCounter.Add(ctx, 1, metric.WithAttributes(attrs...))
    m.durationHistogram.Record(ctx, duration.Seconds(), metric.WithAttributes(attrs...))
    if err != nil {
        m.errorCounter.Add(ctx, 1, metric.WithAttributes(attrs...))
    }
}
```

## Template 9: Optional helper wrapper pattern

```go
import (
    "context"
    "time"

    "go.opentelemetry.io/otel/attribute"
)

func RecordRpcMetrics(m RpcMetricsInterface, networkID uint64, transport, operation string, start time.Time, err error) {
    if m == nil {
        return
    }

    attrs := []attribute.KeyValue{
        attribute.Int64("network.id", int64(networkID)),
        attribute.String("rpc.transport", transport),
        attribute.String("rpc.operation", operation),
    }

    m.Record(context.Background(), attrs, time.Since(start), err)
}
```

## Template 10: DI registration

```go
err := container.Provide(
    metrics.NewDbQueryMetrics,
    dig.As(new(metrics.DbQueryMetricsInterface)),
)
if err != nil {
    panic(err)
}
```

## Notes for adaptation

- Keep interfaces and implementations in adapter-local `metrics` packages.
- Keep call-site helpers responsible for attrs and timing.
- Keep domain/use-case packages free of OTEL instrument construction.
