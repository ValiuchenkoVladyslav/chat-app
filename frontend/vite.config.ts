import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
   plugins: [react(), tailwindcss()],

   root: "./src",
   publicDir: "../public",

   build: {
      outDir: "../dist",
      emptyOutDir: true,

      rolldownOptions: {
         output: {
            codeSplitting: {
               groups: [
                  {
                     name(module) {
                        if (
                           module.includes("react@") ||
                           module.includes("react-dom@")
                        ) {
                           return "vendor";
                        }

                        return null;
                     },
                  },
               ],
            },
         },
      },
   },

   resolve: {
      tsconfigPaths: true,
   },
});
