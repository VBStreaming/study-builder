import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const target = resolve(process.cwd(), "prototype/tests/unit/assistant-proposal.test.ts");
const source = await readFile(target, "utf8");
const fixed = "terminal: { byteCount: 0, truncated: false, included: false },";

if (source.includes(fixed)) {
  console.log("assistant-proposal 테스트 fixture는 이미 수정되어 있습니다.");
  process.exit(0);
}

const legacy = "terminal: { byteCount: 0, truncated: false },";
if (!source.includes(legacy)) {
  throw new Error("assistant-proposal 테스트 fixture의 적용 위치를 찾지 못했습니다.");
}

await writeFile(target, source.replace(legacy, fixed), "utf8");
console.log("assistant-proposal 테스트 fixture에 terminal.included=false를 추가했습니다.");
console.log("검증: cd prototype && npm run typecheck && npm test && npm run build:desktop");
