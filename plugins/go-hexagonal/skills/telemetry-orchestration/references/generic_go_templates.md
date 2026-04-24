# Generic Go Templates for OpenTelemetry Host Orchestration

These templates are framework-agnostic and can be adapted to DI-based or manual wiring hosts.

## Template 1: Telemetry settings

```go
package settings

import (
    "strings"

    "github.com/knadh/koanf/v2"
    "go.uber.org/zap"
)

const (
    TelemetrySettingsKey = "telemetry"
)

type TelemetrySettings struct {
    Enabled     bool   `koanf:"enabled"`
    Endpoint    string `koanf:"endpoint"`
    Insecure    bool   `koanf:"insecure"`
    ServiceName string `koanf:"service_name"`
}

func NewTelemetrySettings(logger *zap.Logger, k *koanf.Koanf) *TelemetrySettings {
    logger.Debug("loading settings", zap.String("key", TelemetrySettingsKey))

    var settings TelemetrySettings
    if err := k.UnmarshalWithConf(TelemetrySettingsKey, &settings, koanf.UnmarshalConf{Tag: "koanf"}); err != nil {
        logger.Fatal("failed to unmarshal telemetry settings", zap.Error(err))
    }

    settings.Endpoint = strings.TrimSpace(settings.Endpoint)
    settings.ServiceName = strings.TrimSpace(settings.ServiceName)

    if settings.Enabled {
        if settings.Endpoint == "" {
            logger.Fatal("telemetry.endpoint is required when telemetry.enabled is true")
        }
        if settings.ServiceName == "" {
            logger.Fatal("telemetry.service_name is required when telemetry.enabled is true")
        }
    }

    logger.Debug("loaded settings", zap.String("key", TelemetrySettingsKey))
    return &settings
}
```

## Template 2: Telemetry bootstrap module

```go
package configurations

import (
    "context"
    "crypto/tls"

    "your/module/path/settings"
    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/exporters/otlp/otlplog/otlploggrpc"
    metricgrpc "go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetricgrpc"
    "go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracegrpc"
    logglobal "go.opentelemetry.io/otel/log/global"
    "go.opentelemetry.io/otel/propagation"
    sdklog "go.opentelemetry.io/otel/sdk/log"
    sdkmetric "go.opentelemetry.io/otel/sdk/metric"
    "go.opentelemetry.io/otel/sdk/resource"
    sdktrace "go.opentelemetry.io/otel/sdk/trace"
    semconv "go.opentelemetry.io/otel/semconv/v1.26.0"
    "go.uber.org/dig"
    "go.uber.org/multierr"
    "go.uber.org/zap"
    "google.golang.org/grpc/credentials"
)

func ConfigureTelemetry(container *dig.Container) func(context.Context) error {
    shutdown := func(ctx context.Context) error { return nil }

    err := container.Invoke(func(telemetrySettings *settings.TelemetrySettings) error {
        if telemetrySettings == nil || !telemetrySettings.Enabled {
            return nil
        }

        ctx := context.Background()
        bootstrapLogger := zap.NewExample()

        traceOpts := []otlptracegrpc.Option{otlptracegrpc.WithEndpoint(telemetrySettings.Endpoint)}
        logOpts := []otlploggrpc.Option{otlploggrpc.WithEndpoint(telemetrySettings.Endpoint)}
        metricOpts := []metricgrpc.Option{metricgrpc.WithEndpoint(telemetrySettings.Endpoint)}

        if telemetrySettings.Insecure {
            traceOpts = append(traceOpts, otlptracegrpc.WithInsecure())
            logOpts = append(logOpts, otlploggrpc.WithInsecure())
            metricOpts = append(metricOpts, metricgrpc.WithInsecure())
        } else {
            creds := credentials.NewTLS(&tls.Config{})
            traceOpts = append(traceOpts, otlptracegrpc.WithTLSCredentials(creds))
            logOpts = append(logOpts, otlploggrpc.WithTLSCredentials(creds))
            metricOpts = append(metricOpts, metricgrpc.WithTLSCredentials(creds))
        }

        traceExporter, err := otlptracegrpc.New(ctx, traceOpts...)
        if err != nil {
            bootstrapLogger.Error("failed to create OTLP trace exporter", zap.Error(err))
            return err
        }
        logExporter, err := otlploggrpc.New(ctx, logOpts...)
        if err != nil {
            bootstrapLogger.Error("failed to create OTLP log exporter", zap.Error(err))
            return err
        }
        metricExporter, err := metricgrpc.New(ctx, metricOpts...)
        if err != nil {
            bootstrapLogger.Error("failed to create OTLP metric exporter", zap.Error(err))
            return err
        }

        res, err := resource.New(ctx,
            resource.WithSchemaURL(semconv.SchemaURL),
            resource.WithAttributes(semconv.ServiceName(telemetrySettings.ServiceName)),
        )
        if err != nil {
            bootstrapLogger.Error("failed to build telemetry resource", zap.Error(err))
            return err
        }

        tp := sdktrace.NewTracerProvider(
            sdktrace.WithBatcher(traceExporter),
            sdktrace.WithResource(res),
        )
        mp := sdkmetric.NewMeterProvider(
            sdkmetric.WithReader(sdkmetric.NewPeriodicReader(metricExporter)),
            sdkmetric.WithResource(res),
        )
        lp := sdklog.NewLoggerProvider(
            sdklog.WithProcessor(sdklog.NewBatchProcessor(logExporter)),
            sdklog.WithResource(res),
        )

        otel.SetTracerProvider(tp)
        otel.SetMeterProvider(mp)
        logglobal.SetLoggerProvider(lp)
        otel.SetTextMapPropagator(propagation.NewCompositeTextMapPropagator(
            propagation.TraceContext{},
            propagation.Baggage{},
        ))

        shutdown = func(ctx context.Context) error {
            var shutdownErr error
            if err := tp.Shutdown(ctx); err != nil {
                shutdownErr = multierr.Append(shutdownErr, err)
            }
            if err := mp.Shutdown(ctx); err != nil {
                shutdownErr = multierr.Append(shutdownErr, err)
            }
            if err := lp.Shutdown(ctx); err != nil {
                shutdownErr = multierr.Append(shutdownErr, err)
            }
            return shutdownErr
        }

        return nil
    })
    if err != nil {
        panic(err)
    }

    return shutdown
}
```

## Template 3: Host entrypoint wiring

```go
package main

import (
    "context"
    "fmt"

    commonconfig "your/module/path/common/configurations"
    hostconfig "your/module/path/host/configurations"
    "your/module/path/host/settings"
    "github.com/gofiber/fiber/v2"
    "go.uber.org/zap"
)

func main() {
    k, err := commonconfig.LoadKoanfConfig()
    if err != nil {
        panic(err)
    }

    container := hostconfig.ConfigureDI(k)
    commonconfig.ConfigureLogging(container, k)
    shutdownTelemetry := commonconfig.ConfigureTelemetry(container)
    defer shutdownTelemetry(context.Background())

    // Configure other infrastructure after telemetry wiring.
    hostconfig.ConfigureServer(container)
    commonconfig.ConfigureDatabase(container)

    err = container.Invoke(func(app *fiber.App, logger *zap.Logger, hostSettings *settings.HostSettings) error {
        port := fmt.Sprintf("%d", hostSettings.Port)
        logger.Info("Starting server on port " + port)
        return app.Listen(fmt.Sprintf(":%s", port))
    })
    if err != nil {
        panic(err)
    }
}
```

## Notes for adaptation

- Keep telemetry bootstrap callable from host startup as `shutdown := ConfigureTelemetry(container)`.
- Keep `defer shutdown(context.Background())` in entrypoint for baseline parity.
