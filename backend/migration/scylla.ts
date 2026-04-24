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
      WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 1};
   `);

   await client.execute(`
      CREATE TABLE IF NOT EXISTS ${env.SCYLLA_KEYSPACE}.chats (
         "id" timeuuid PRIMARY KEY
      );
   `);

   await client.execute(`
      CREATE TABLE IF NOT EXISTS ${env.SCYLLA_KEYSPACE}.groups (
         "id" timeuuid PRIMARY KEY,
         "title" text
      );
   `);

   // server channels may be groups?

   await client.execute(`
      CREATE TABLE IF NOT EXISTS ${env.SCYLLA_KEYSPACE}.chat_participants (
         "chatId" timeuuid,
         "userId" int,
         PRIMARY KEY (("chatId"), "userId")
      );
   `);

   await client.execute(`
      CREATE MATERIALIZED VIEW IF NOT EXISTS ${env.SCYLLA_KEYSPACE}.chat_participants_by_user AS
         SELECT "chatId", "userId"
         FROM ${env.SCYLLA_KEYSPACE}.chat_participants
         WHERE "userId" IS NOT NULL AND "chatId" IS NOT NULL
         PRIMARY KEY (("userId"), "chatId");
   `);

   await client.execute(`
      CREATE TABLE IF NOT EXISTS ${env.SCYLLA_KEYSPACE}.messages (
         "chatId" timeuuid,
         "id" timeuuid,
         "authorId" bigint,
         "text" text,
         PRIMARY KEY ("chatId", "id")
      ) WITH CLUSTERING ORDER BY ("id" DESC);
   `);

   console.log("Migration successful");
} catch (err) {
   console.error("Migration failed:", err);
} finally {
   await client.shutdown();
}
