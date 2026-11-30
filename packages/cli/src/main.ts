import { SCHEMA_VERSION } from "@study-builder/core";
import { DEFAULT_LOCAL_API_PORT, startLocalApi } from "./local-api.js";

export async function main(args: string[]): Promise<number> {
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    console.log(`Usage: study-builder serve [--port ${DEFAULT_LOCAL_API_PORT}]\n\nStudy Builder textbook format: v${SCHEMA_VERSION}`);
    return 0;
  }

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
