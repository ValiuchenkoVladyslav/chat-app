import { createCipheriv, createDecipheriv } from "node:crypto";

const IV_LEN = 12;
const AUTH_TAG_LEN = 16;

export function encrypt(plaintext: Uint8Array, key: Uint8Array): Buffer {
   const iv = crypto.getRandomValues(new Uint8Array(IV_LEN));

   const cipher = createCipheriv("aes-256-gcm", key, iv);

   return Buffer.concat([
      iv,
      cipher.update(plaintext),
      cipher.final(),
      cipher.getAuthTag(),
   ]);
}

export function decrypt(
   encrypted: Uint8Array,
   key: Uint8Array,
): Buffer | Error {
   try {
      const decipher = createDecipheriv(
         "aes-256-gcm",
         key,
         encrypted.subarray(0, IV_LEN),
      );

      decipher.setAuthTag(encrypted.subarray(encrypted.length - AUTH_TAG_LEN));

      return Buffer.concat([
         decipher.update(
            encrypted.subarray(IV_LEN, encrypted.length - AUTH_TAG_LEN),
         ),
         decipher.final(),
      ]);
   } catch {
      return new Error("Failed to decrypt");
   }
}
