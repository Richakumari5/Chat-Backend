import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import YAML from "yaml";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const openApiPath = path.join(projectRoot, "docs", "openapi.yaml");

export const openApiDocument = YAML.parse(fs.readFileSync(openApiPath, "utf8")) as Record<
  string,
  unknown
>;
