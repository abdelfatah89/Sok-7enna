import { build } from "esbuild";
import postcss from "postcss";
import tailwindcss from "@tailwindcss/postcss";
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const hosted = process.argv.includes("--hosted");

if (hosted && existsSync(".env")) process.loadEnvFile(".env");

const supabaseUrl =
  hosted ? process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "" : "";
const supabaseKey =
  hosted ? process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || "" : "";
if (hosted) {
  if (
    !URL.canParse(supabaseUrl) ||
    new URL(supabaseUrl).protocol !== "https:"
  ) {
    throw new Error("SUPABASE_URL must be the HTTPS project URL.");
  }
  if (!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(supabaseKey)) {
    throw new Error("SUPABASE_PUBLISHABLE_KEY must be a publishable key.");
  }
}

const file = (path) => readFileSync(path, "utf8");
const fonts = readdirSync("src/fonts")
  .filter((f) => f.endsWith(".woff2"))
  .map((f) => {
    const [family, weight] = f.split(".")[0].split("-");
    const data = readFileSync("src/fonts/" + f).toString("base64");
    return `@font-face{font-family:${family};font-weight:${weight || "200 800"};font-display:swap;src:url(data:font/woff2;base64,${data}) format("woff2")}`;
  })
  .join("\n");
const styles = await postcss([tailwindcss({ optimize: true })]).process(
  file("src/main.css"),
  { from: resolve("src/main.css") },
);
const bundle = await build({
  entryPoints: ["src/main.tsx"],
  bundle: true,
  write: false,
  minify: true,
  charset: "utf8",
  target: "es2022",
  format: "iife",
  define: {
    "process.env.NODE_ENV": '"production"',
    __SOK_SUPABASE_URL__: JSON.stringify(supabaseUrl),
    __SOK_SUPABASE_PUBLISHABLE_KEY__: JSON.stringify(supabaseKey),
  },
  loader: { ".svg": "dataurl" },
});
const licenses = [
  "src/fonts/IBM-LICENSE.txt",
  "src/fonts/Manrope-LICENSE.txt",
  "node_modules/react/LICENSE",
  "node_modules/react-dom/LICENSE",
  "node_modules/tailwindcss/LICENSE",
]
  .map(file)
  .join("\n");
writeFileSync(
  hosted ? "hosted.html" : "index.html",
  file("src/index.html")
    .replace("/* styles */", () => fonts + styles.css)
    .replace("/* script */", () =>
      bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script"),
    ) +
    "\n<!-- " +
    licenses +
    " -->\n",
);
