//! https://github.com/oven-sh/bun/pull/25837

import { createCipheriv, createDecipheriv } from "node:crypto";

const NONCE_LEN = 12;

export function encrypt(plaintext: Uint8Array, key: Uint8Array): Buffer {
   const nonce = crypto.getRandomValues(new Uint8Array(NONCE_LEN));

   const cipher = createCipheriv("chacha20", key, nonce);

   return Buffer.concat([nonce, cipher.update(plaintext), cipher.final()]);
}

export function decrypt(encrypted: Uint8Array, key: Uint8Array): Buffer {
   const decipher = createDecipheriv(
      "chacha20",
      key,
      encrypted.subarray(0, NONCE_LEN),
   );

   return Buffer.concat([
      decipher.update(encrypted.subarray(NONCE_LEN)),
      decipher.final(),
   ]);
}
