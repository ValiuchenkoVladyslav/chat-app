import { Client } from "cassandra-driver";

const env = process.env as Record<string, string>;

const client = new Client({
   contactPoints: JSON.parse(env.SCYLLA_CONTACT_POINTS),
   localDataCenter: env.SCYLLA_LOCAL_DATACENTER,

   credentials: {
      username: env.SCYLLA_USERNAME,
      password: env.SCYLLA_PASSWORD,
   },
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
         PRIMARY KEY ("chatId", "userId")
      );
   `);

   await client.execute(`
      CREATE MATERIALIZED VIEW IF NOT EXISTS ${env.SCYLLA_KEYSPACE}.chat_participant_by_user AS
         SELECT "chatId", "userId"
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
