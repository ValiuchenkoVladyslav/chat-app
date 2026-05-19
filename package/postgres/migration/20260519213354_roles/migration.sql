CREATE TABLE "Permissions" (
	"userId" integer PRIMARY KEY,
	"dashboard" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "Permissions" ADD CONSTRAINT "Permissions_userId_User_id_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "User" DROP CONSTRAINT "AuthCredentialsCheck", ADD CONSTRAINT "AuthCredentialsCheck" CHECK (((("emailPassCreds" is not null)) or (("googleOAuthCreds" is not null))));