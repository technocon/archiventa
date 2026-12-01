import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { fileURLToPath, URL } from "node:url"
import { BRAND_NAME, SITE_DESCRIPTION } from "./src/brand"

// The page <title> and description follow the brand config, so a rename is one edit in src/brand.ts.
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    {
      name: "brand-html",
      transformIndexHtml: (html) =>
        html.replace(/%BRAND_NAME%/g, BRAND_NAME).replace(/%SITE_DESCRIPTION%/g, SITE_DESCRIPTION),
    },
  ],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: {
    // SINGLE_FILE=1 inlines the font too, for the one-file preview; the normal build ships it as its own cached file.
    assetsInlineLimit: process.env.SINGLE_FILE ? 400000 : 65536,
    rollupOptions: {
      output: {
        banner:
          "/*! Based on Mosaic Prompt Template by Kedhareswer Naidu (https://kedhar.pages.dev), MIT License. See THIRD_PARTY_NOTICES.md. */",
      },
    },
  },
})
