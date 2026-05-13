import { context, propagation, trace } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import { W3CTraceContextPropagator } from "@opentelemetry/core";
import { registerInstrumentations } from "@opentelemetry/instrumentation";
import { resourceFromAttributes } from "@opentelemetry/resources";
import {
   BasicTracerProvider,
   BatchSpanProcessor,
} from "@opentelemetry/sdk-trace-base";
import {
   ATTR_SERVICE_NAME,
   ATTR_SERVICE_VERSION,
} from "@opentelemetry/semantic-conventions";

import { ORPCInstrumentation } from "@orpc/otel";

import { VERSION } from "~/env";
import { ClickhouseExporter } from "./instrumentation.exporter";

const tracerProvider = new BasicTracerProvider({
   resource: resourceFromAttributes({
      [ATTR_SERVICE_NAME]: "chat-backend",
      [ATTR_SERVICE_VERSION]: VERSION,
   }),

   spanProcessors: [new BatchSpanProcessor(new ClickhouseExporter())],
});

trace.setGlobalTracerProvider(tracerProvider);

context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());

propagation.setGlobalPropagator(new W3CTraceContextPropagator());

registerInstrumentations({
   tracerProvider,
   instrumentations: [new ORPCInstrumentation()],
});
