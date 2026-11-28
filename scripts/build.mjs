import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = new URL("../", import.meta.url);
const read = (name) => readFile(new URL(name, root), "utf8");
const [frame, stylesheet, three, license, app] = await Promise.all([
  read("src/index.html"),
  read("src/styles/presentation.css"),
  read("vendor/three.min.js"),
  read("vendor/THREE-LICENSE.txt"),
  build({
    absWorkingDir: fileURLToPath(root),
    entryPoints: ["src/main.js"],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: ["chrome120", "firefox122", "safari17.4"],
    write: false,
  }),
]);
const script = (code) =>
  "<script>\n" + code.replace(/<\/script/gi, "<\\/script") + "\n</script>";
const result = frame
  .replace(
    "<!-- INLINE_STYLES -->",
    () => "<style>\n" + stylesheet + "\n</style>",
  )
  .replace(
    "<!-- INLINE_SCRIPTS -->",
    () =>
      "<!--\n" +
      license +
      "-->\n" +
      script(three) +
      "\n" +
      script(app.outputFiles[0].text),
  );

await mkdir(new URL("dist/", root), { recursive: true });
await writeFile(new URL("dist/index.html", root), result);
console.log("Built dist/index.html for browser and offline presentation.");
