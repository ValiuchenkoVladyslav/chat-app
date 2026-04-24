CREATE TABLE "EmailPassCredentials" (
	"email" text PRIMARY KEY NOT NULL,
	"passwordHash" text NOT NULL,
	"createdAt" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "GoogleOAuthCredentials" (
	"email" text PRIMARY KEY NOT NULL,
	"googleId" text NOT NULL,
	"createdAt" timestamp DEFAULT now(),
	CONSTRAINT "GoogleOAuthCredentials_googleId_unique" UNIQUE("googleId")
);
--> statement-breakpoint
CREATE TABLE "Session" (
	"tokenHash" text PRIMARY KEY NOT NULL,
	"expiresAt" timestamp NOT NULL,
	"userId" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "User" ADD COLUMN "emailPassCreds" text;--> statement-breakpoint
ALTER TABLE "User" ADD COLUMN "googleOAuthCreds" text;--> statement-breakpoint
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ExpiresAtIdx" ON "Session" USING btree ("expiresAt");--> statement-breakpoint
ALTER TABLE "User" ADD CONSTRAINT "User_emailPassCreds_EmailPassCredentials_email_fk" FOREIGN KEY ("emailPassCreds") REFERENCES "public"."EmailPassCredentials"("email") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "User" ADD CONSTRAINT "User_googleOAuthCreds_GoogleOAuthCredentials_email_fk" FOREIGN KEY ("googleOAuthCreds") REFERENCES "public"."GoogleOAuthCredentials"("email") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "EmailIdx" ON "User" USING btree ("emailPassCreds");--> statement-breakpoint
CREATE INDEX "GoogleEmailIdx" ON "User" USING btree ("googleOAuthCreds");--> statement-breakpoint
ALTER TABLE "User" DROP COLUMN "credentials";--> statement-breakpoint
ALTER TABLE "User" ADD CONSTRAINT "User_username_unique" UNIQUE("username");--> statement-breakpoint
ALTER TABLE "User" ADD CONSTRAINT "AuthCredentialsCheck" CHECK (("User"."emailPassCreds" is not null or "User"."googleOAuthCreds" is not null));