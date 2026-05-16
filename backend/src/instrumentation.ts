import { context, propagation, trace } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import {
   type ExportResult,
   ExportResultCode,
   W3CTraceContextPropagator,
} from "@opentelemetry/core";
import { registerInstrumentations } from "@opentelemetry/instrumentation";
import {
   BasicTracerProvider,
   BatchSpanProcessor,
   type ReadableSpan,
   type SpanExporter,
} from "@opentelemetry/sdk-trace-base";

import { ORPCInstrumentation } from "@orpc/otel";
import { observability } from "~/clickhouse";
import { Log } from "~/logger";

class ClickhouseExporter implements SpanExporter {
   async export(
      spans: ReadableSpan[],
      resultCallback: (result: ExportResult) => void,
   ): Promise<void> {
      try {
         if (spans.length > 0) {
            await observability.writeTraces(spans);
         }

         resultCallback({
            code: ExportResultCode.SUCCESS,
         });
      } catch (err) {
         Log.error(
            `Clickhouse exporter failed: ${err instanceof Error ? err.message : "unknown error"}`,
         );

         resultCallback({
            code: ExportResultCode.FAILED,
         });
      }
   }

   async shutdown() {}
}

const tracerProvider = new BasicTracerProvider({
   spanProcessors: [new BatchSpanProcessor(new ClickhouseExporter())],
});

trace.setGlobalTracerProvider(tracerProvider);

context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());

propagation.setGlobalPropagator(new W3CTraceContextPropagator());

registerInstrumentations({
   tracerProvider,
   instrumentations: [new ORPCInstrumentation()],
});
