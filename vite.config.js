import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    rolldownOptions: {
      input: {
        home: resolve(import.meta.dirname, "index.html"),
        story: resolve(import.meta.dirname, "story", "index.html"),
        work: resolve(import.meta.dirname, "work", "index.html"),
        things: resolve(import.meta.dirname, "things", "index.html"),
      },
    },
  },
});
