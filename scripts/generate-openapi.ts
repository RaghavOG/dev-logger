import fs from "fs";
import path from "path";
import { getOpenApiSpec } from "../src/lib/openapi";

async function main() {
  console.log("Generating DevLogger OpenAPI 3.1.0 Specification...");
  const spec = getOpenApiSpec();
  const jsonContent = JSON.stringify(spec, null, 2);

  // Single canonical OpenAPI JSON file at root
  const rootPath = path.join(process.cwd(), "openapi.json");
  fs.writeFileSync(rootPath, jsonContent, "utf-8");

  console.log(`✓ Generated canonical spec: ${rootPath}`);
  console.log(`✓ Endpoints documented: ${Object.keys(spec.paths).length}`);
  console.log(`✓ Schemas documented: ${Object.keys(spec.components.schemas).length}`);
}

main().catch((err) => {
  console.error("Failed to generate OpenAPI spec:", err);
  process.exit(1);
});
