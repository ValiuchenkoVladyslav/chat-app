import { SpanStatusCode, trace } from "@opentelemetry/api";
import {
   ATTR_DB_QUERY_TEXT,
   ATTR_DB_SYSTEM_NAME,
} from "@opentelemetry/semantic-conventions";
import {
   types as CDTypes,
   Client,
   type QueryOptions,
   type types,
} from "cassandra-driver";
import { env } from "~/env";

export const client = new Client({
   contactPoints: env.SCYLLA_CONTACT_POINTS,
   localDataCenter: env.SCYLLA_LOCAL_DATACENTER,

   keyspace: env.SCYLLA_KEYSPACE,

   credentials: {
      username: env.SCYLLA_USERNAME,
      password: env.SCYLLA_PASSWORD,
   },
});

/// === OTEL INSTRUMENTATION ===
const originalExecute = client.execute.bind(client);
const originalBatch = client.batch.bind(client);

const tracer = trace.getTracer("scylla-cassandra-driver");

client.execute = async (...args: Parameters<Client["execute"]>) => {
   return tracer.startActiveSpan(
      "cassandra.execute",
      {
         attributes: {
            [ATTR_DB_SYSTEM_NAME]: "cassandra",
            [ATTR_DB_QUERY_TEXT]: args[0],
         },
      },
      async (span) => {
         try {
            return await originalExecute(...args);
         } catch (err) {
            span.recordException(
               err instanceof Error ? err : new Error(String(err)),
            );

            span.setStatus({
               code: SpanStatusCode.ERROR,
               message: err instanceof Error ? err.message : String(err),
            });

            throw err;
         } finally {
            span.end();
         }
      },
   );
};

client.batch = (async (...args: Parameters<Client["batch"]>) => {
   return tracer.startActiveSpan(
      "cassandra.batch",
      {
         attributes: {
            [ATTR_DB_SYSTEM_NAME]: "cassandra",
            [ATTR_DB_QUERY_TEXT]: args[0]
               .map((q) => (typeof q === "string" ? q : q.query))
               .join("; "),
         },
      },
      async (span) => {
         try {
            return (await originalBatch(...args)) as unknown as types.ResultSet;
         } catch (err) {
            span.recordException(
               err instanceof Error ? err : new Error(String(err)),
            );

            span.setStatus({
               code: SpanStatusCode.ERROR,
               message: err instanceof Error ? err.message : String(err),
            });

            throw err;
         } finally {
            span.end();
         }
      },
   );
}) as Client["batch"];

/// === UTILS ====
export const uuidv1 = CDTypes.TimeUuid;

export const PREPARE: QueryOptions = {
   prepare: true,
};

export const PREPARE_LOGGED: QueryOptions = {
   prepare: true,
   logged: true,
};
