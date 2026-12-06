import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import netlify from "@netlify/vite-plugin-tanstack-start";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  server: { port: 3001 },
  plugins: [
    netlify({
      dev: {
        // No Edge Functions to emulate; avoid the Deno runtime dependency in dev.
        edgeFunctions: { enabled: false },
      },
    }),
    tailwindcss(),
    tanstackStart({
      prerender: {
        enabled: true,
        filter: ({ path }) => {
          const url = new URL(path, "http://localhost");

          return url.pathname !== "/book" && !url.search;
        },
        crawlLinks: true,
        autoSubfolderIndex: true,
        autoStaticPathsDiscovery: true,
        failOnError: true,
        onSuccess: ({ page }) => {
          console.log(`Rendered ${page.path}!`);
        },
      },
    }),
    viteReact(),
  ],
});
