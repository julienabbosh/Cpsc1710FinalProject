import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
const cache = new Map();
const root = path.resolve("lib");
function moduleUrl(file) {
  if (cache.has(file)) return cache.get(file);
  let source = fs.readFileSync(file, "utf8");
  source = source.replace(
    /import (\w+) from ["'](.+\.json)["'];/g,
    (_, name, relative) =>
      `const ${name}=${fs.readFileSync(path.resolve(path.dirname(file), relative), "utf8")};`,
  );
  source = source.replace(
    /from ["'](\.\.?\/[^"']+)["']/g,
    (_, relative) =>
      "from " +
      JSON.stringify(
        moduleUrl(path.resolve(path.dirname(file), relative + ".ts")),
      ),
  );
  const code = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ES2022,
    },
  }).outputText;
  const url =
    "data:text/javascript;base64," + Buffer.from(code).toString("base64");
  cache.set(file, url);
  return url;
}
export const load = (name) => import(moduleUrl(path.join(root, name + ".ts")));
