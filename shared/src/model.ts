import { hex, int, object, type output, string, uuid } from "zod/v4";

export function str(min: number, max: number) {
   return string().trim().min(min).max(max);
}

export const securityCode = hex().length(8).brand<"securityCode">();

export namespace User {
   export const schema = object({
      id: int().nonnegative().brand<"userId">(),
      username: str(3, 16).brand<"username">(),
      password: str(8, 64).brand<"password">(),
      pfp: uuid().brand<"pfp">(),
   });

   export type Valid = output<typeof schema>;
   export type Public = Omit<Valid, "password">;
}

export namespace Chat {
   export const schema = object({
      id: uuid().brand<"chatId">(),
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
      id: uuid().brand<"messageId">(),
      text: str(1, 2048).brand<"text">(),
      chatId: Chat.schema.shape.id,
      author: User.schema.shape.id,
   });

   export type Valid = output<typeof schema>;
}
