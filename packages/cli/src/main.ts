import { exportPreviewCommand, generateCommand, inspectCommand } from "./book-commands.js";
import { fixtureSelector, ProviderFault, SCHEMA_VERSION } from "@study-builder/core";
import { DEFAULT_LOCAL_API_PORT, startLocalApi } from "./local-api.js";
import { parseServeOptions } from "./serve-options.js";

const serveUsage = `serve [--port ${DEFAULT_LOCAL_API_PORT}] [--provider mock|codex|http] [--model MODEL] [--base-url URL]
    Jobs default to mock. A live provider requires --model. HTTP uses --base-url or
    STUDY_BUILDER_BASE_URL and optional STUDY_BUILDER_API_KEY. Codex requires a
    verified STUDY_BUILDER_CODEX_CONFIG deployment profile (see README).`;

export async function main(args: string[]): Promise<number> {
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    console.log(`Usage: study-builder <command>
  generate --topic TOPIC --out DIR [--vault ${fixtureSelector}] [--sources FILE] [--resume]
           [--provider mock|codex|http] [--model MODEL] [--share-profile]
  inspect OUT
  export-preview --out OUT [--vault ${fixtureSelector}]
  ${serveUsage}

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
    if (args.length === 2 && (args[1] === "--help" || args[1] === "-h")) {
      console.log(`Usage: study-builder ${serveUsage}`);
      return 0;
    }
    let options;
    try {
      options = await parseServeOptions(args.slice(1));
    } catch (error) {
      console.error(error instanceof ProviderFault ? error.code : "INVALID_ARGUMENTS");
      return 2;
    }
    try {
      const api = await startLocalApi(options);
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
