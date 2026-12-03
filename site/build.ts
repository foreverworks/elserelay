// Builds the site's one script: strips the types from src/film.ts into film.js, with Node alone.
// Run from the repository root: node site/build.ts
import { stripTypeScriptTypes } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";

const here = new URL(".", import.meta.url);
const source = readFileSync(new URL("src/film.ts", here), "utf8");
writeFileSync(new URL("film.js", here), `// Built from src/film.ts by build.ts; edit that file, not this one.\n${stripTypeScriptTypes(source)}`);
