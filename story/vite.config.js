import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// One self-contained dist/index.html, so the film opens with a double click (no server, no internet).
export default defineConfig({ plugins: [viteSingleFile()], build: { target: "es2020" } });
