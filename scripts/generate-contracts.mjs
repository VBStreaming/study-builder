import { writeFile } from "node:fs/promises";
import { exportWireSchema, wireSchemas } from "@study-builder/core";

const root = new URL("../contracts/v1/", import.meta.url);
await Promise.all(Object.entries(wireSchemas).map(([name, schema]) =>
  writeFile(new URL(`${name}.schema.json`, root), JSON.stringify(exportWireSchema(schema), null, 2) + "\n"),
));
