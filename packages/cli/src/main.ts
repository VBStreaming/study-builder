import { SCHEMA_VERSION } from "@study-builder/core";

export function main(args: string[]): number {
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    console.log(`Usage: study-builder --help\n\nStudy Builder textbook format: v${SCHEMA_VERSION}`);
    return 0;
  }

  console.error("Unsupported command. Run study-builder --help.");
  return 2;
}
