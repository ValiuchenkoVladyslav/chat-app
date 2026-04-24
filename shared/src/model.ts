import {
   coerce,
   date,
   email,
   hex,
   int,
   object,
   type output,
   string,
   uuid,
} from "zod/v4";

export function str(min: number, max: number) {
   return string().trim().min(min).max(max);
}

// cassandra-driver returns TimeUuid object which has .toString method
export const timeUuid = coerce.string().pipe(uuid({ version: "v1" }));

export const securityCode = hex().length(8).brand<"securityCode">();

export namespace User {
   export const credentialsSchema = object({
      email: email().brand<"email">(),
      password: str(8, 64).brand<"password">(),
   });

   export const schema = object({
      id: int().nonnegative().brand<"userId">(),
      createdAt: date().brand<"userCreatedAt">(),
      username: str(3, 16).brand<"username">(),
      pfp: uuid({ version: "v1" }).brand<"pfp">(),

      credentials: credentialsSchema,
   });

   export type Valid = output<typeof schema>;
   export type Public = Omit<Valid, "credentials">;
}

export namespace Chat {
   export const schema = object({
      id: timeUuid.brand<"chatId">(),
   });

   export type Valid = output<typeof schema>;
}

export namespace Group {
   export const schema = Chat.schema.extend({
      title: str(0, 32).brand<"groupTitle">(),
   });

   export type Valid = output<typeof schema>;
}

export namespace Message {
   export const schema = object({
      id: timeUuid.brand<"messageId">(),
      text: str(1, 2048).brand<"text">(),
      chatId: Chat.schema.shape.id,
      author: User.schema.shape.id,
   });

   export type Valid = output<typeof schema>;
}
