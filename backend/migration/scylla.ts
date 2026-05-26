import { Client, tracker } from "cassandra-driver";

const env = process.env as Record<string, string>;

const requestTracker = new tracker.RequestLogger({
   logNormalRequests: true,
   logErroredRequests: true,
});

function toMillis(latency: number[]) {
   return latency[0] * 1000 + latency[1] / 1000000;
}

requestTracker.onSuccess = (
   host,
   query,
   _params,
   _options,
   _reqLen,
   _resLen,
   latency,
) => {
   console.log(
      `[SCYLLA ${host.address} - ${~~toMillis(latency)}ms] Query: ${query}`,
   );
};

requestTracker.onError = (
   host,
   query,
   _params,
   _options,
   _reqLen,
   _resLen,
   latency,
) => {
   console.log(
      `[SCYLLA ERROR ${host.address} - ${~~toMillis(latency)}ms] Query: ${query}`,
   );
};

const client = new Client({
   contactPoints: JSON.parse(env.SCYLLA_CONTACT_POINTS),
   localDataCenter: env.SCYLLA_LOCAL_DATACENTER,

   credentials: {
      username: env.SCYLLA_USERNAME,
      password: env.SCYLLA_PASSWORD,
   },

   requestTracker,
});

try {
   await client.execute(`
      CREATE KEYSPACE IF NOT EXISTS ${env.SCYLLA_KEYSPACE} 
      WITH replication = {'class': 'NetworkTopologyStrategy', 'replication_factor': 1};
   `);

   // chat without title is a direct chat
   // chat with title is a group chat
   await client.execute(`
      CREATE TABLE IF NOT EXISTS ${env.SCYLLA_KEYSPACE}.chat (
         id TIMEUUID PRIMARY KEY,
         title TEXT
      );
   `);

   await client.execute(`
      CREATE TABLE IF NOT EXISTS ${env.SCYLLA_KEYSPACE}.chat_participant (
         "chatId" TIMEUUID,
         "userId" INT,
         direct BOOLEAN,
         PRIMARY KEY ("chatId", "userId")
      );
   `);

   await client.execute(`
      CREATE MATERIALIZED VIEW IF NOT EXISTS ${env.SCYLLA_KEYSPACE}.chat_participant_by_user AS
         SELECT "chatId", "userId", direct
         FROM ${env.SCYLLA_KEYSPACE}.chat_participant
         WHERE "userId" IS NOT NULL AND "chatId" IS NOT NULL
         PRIMARY KEY ("userId", "chatId");
   `);

   await client.execute(`
      CREATE TABLE IF NOT EXISTS ${env.SCYLLA_KEYSPACE}.message (
         "chatId" TIMEUUID,
         id TIMEUUID,
         "authorId" INT,
         "text" TEXT,
         PRIMARY KEY ("chatId", id)
      ) WITH CLUSTERING ORDER BY (id DESC);
   `);

   console.log("Migration successful");
} catch (err) {
   console.error("Migration failed:", err);
} finally {
   await client.shutdown();
}
