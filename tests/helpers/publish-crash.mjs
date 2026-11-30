import { runTextbookPipeline } from "@study-builder/core";

const [out, stopAt] = process.argv.slice(2);
globalThis.fetch = () => { throw new Error("unexpected network"); };

await runTextbookPipeline({
  out,
  topic: "MSA",
  async onPublishPhase(phase) {
    if (phase !== stopAt) return;
    process.send(phase);
    await new Promise(() => { setInterval(() => {}, 60_000); });
  },
});
