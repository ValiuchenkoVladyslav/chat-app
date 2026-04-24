const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** `TextEncoder` & `TextDecoder` singleton */
export const Text = {
   encode(str: string) {
      return encoder.encode(str);
   },

   decode(arr: ArrayBufferLike | Uint8Array, options?: TextDecodeOptions) {
      return decoder.decode(arr, options);
   },
};
