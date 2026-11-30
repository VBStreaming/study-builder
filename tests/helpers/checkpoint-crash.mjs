import { z } from "zod";
import { runCheckpointStages } from "@study-builder/core";

const schema = z.strictObject({ schemaVersion: z.literal(1), text: z.string() });
await runCheckpointStages({ out: process.argv[2], topic: "MSA" }, [
  {
    id: "first",
    schemaVersion: 1,
    algorithmVersion: 1,
    schema,
    run: () => ({ schemaVersion: 1, text: "A" }),
  },
  {
    id: "second",
    schemaVersion: 1,
    algorithmVersion: 1,
    schema,
    async run() {
      process.stdout.write("second stage entered\n");
      await new Promise(() => setInterval(() => {}, 60_000));
    },
  },
]);
