import { exportPreviewCommand, generateCommand, inspectCommand } from "./book-commands.js";
import { fixtureSelector, SCHEMA_VERSION } from "@study-builder/core";
import { DEFAULT_LOCAL_API_PORT, startLocalApi } from "./local-api.js";

export async function main(args: string[]): Promise<number> {
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    console.log(`Usage: study-builder <command>
  generate --topic TOPIC --out DIR [--vault ${fixtureSelector}] [--sources FILE] [--resume]
           [--provider mock|codex|http] [--model MODEL] [--share-profile]
  inspect OUT
  export-preview --out OUT [--vault ${fixtureSelector}]
  serve [--port ${DEFAULT_LOCAL_API_PORT}]

Offline examples (use fresh output directories):
  npm run study-builder -- generate --topic msa --out out/beginner
  npm run study-builder -- generate --topic msa --out out/student --vault ${fixtureSelector}
  npm run study-builder -- inspect out/student
  npm run study-builder -- export-preview --out out/student --vault ${fixtureSelector}

Study Builder textbook format: v${SCHEMA_VERSION}`);
    return 0;
  }

  if (args[0] === "generate") return generateCommand(args.slice(1));
  if (args[0] === "inspect") return inspectCommand(args.slice(1));
  if (args[0] === "export-preview") return exportPreviewCommand(args.slice(1));

  if (args[0] === "serve") {
    if (args.length !== 1 && (args.length !== 3 || args[1] !== "--port" || !/^\d{1,5}$/.test(args[2]) || Number(args[2]) > 65535)) {
      console.error("Usage: study-builder serve [--port 4317]");
      return 2;
    }
    try {
      const api = await startLocalApi({ port: args.length === 3 ? Number(args[2]) : DEFAULT_LOCAL_API_PORT });
      console.log(`Study Builder local API: ${api.baseUrl}`);
      return 0;
    } catch {
      console.error("LOCAL_API_START_FAILED");
      return 3;
    }
  }

  console.error("Unsupported command. Run study-builder --help.");
  return 2;
}
