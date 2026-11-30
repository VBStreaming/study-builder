import { z } from "zod";
import { digestJson } from "../pipeline/canonical-json.js";
import { DigestSchema, IdSchema, nonBlank, RelativePathSchema, SCHEMA_VERSION } from "./wire.js";

export const PracticeAdapterIdentitySchema = z.strictObject({
  id: IdSchema,
  version: z.int().min(1).max(10_000),
});

const starterFileSchema = z.strictObject({
  path: RelativePathSchema.max(160).regex(/^(?!\.|\s)(?:(?!\/\.|\/\s)[^:*?"<>|])+(?![\s\S])/),
  text: z.string().min(1).max(8_192),
});
const caseSchema = z.strictObject({
  id: IdSchema,
  input: z.string().max(2_048),
  expected: z.string().max(2_048),
});
const exercise = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: IdSchema,
  chapterId: IdSchema,
  adapter: PracticeAdapterIdentitySchema,
  conceptIds: z.array(IdSchema).min(1).max(2),
  objectiveIds: z.array(IdSchema).min(1).max(2),
  problem: nonBlank(2_000),
  deliverable: nonBlank(500),
  language: IdSchema,
  starterFiles: z.array(starterFileSchema).min(1).max(8),
  examples: z.array(caseSchema).min(1).max(8),
  criteria: z.array(nonBlank(300)).min(1).max(8),
});
const hiddenCases = z.array(caseSchema).min(1).max(16);

export const PracticeSpecSchema = exercise.extend({ hiddenCases });
export const PublicExerciseSchema = exercise.extend({ hiddenSetId: DigestSchema });
export const PrivatePracticeSetSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: DigestSchema,
  chapterId: IdSchema,
  practiceId: IdSchema,
  hiddenCases,
});

export type PracticeSpec = z.infer<typeof PracticeSpecSchema>;
export type PublicExercise = z.infer<typeof PublicExerciseSchema>;
export type PrivatePracticeSet = z.infer<typeof PrivatePracticeSetSchema>;

export interface PracticeChapter {
  readonly id: string;
  readonly conceptIds: readonly string[];
  readonly objectiveIds: readonly string[];
}

export interface PracticeAdapter {
  readonly id: string;
  readonly version: number;
  build(chapter: PracticeChapter): unknown;
  validate(spec: PracticeSpec): boolean;
}

const MAX_STARTER_BYTES = 32 * 1024;
const MAX_STARTER_FILE_BYTES = 8 * 1024;
const MAX_CASE_FIELD_BYTES = 2 * 1024;
const MAX_CASE_BYTES = 32 * 1024;

function uniqueSubset(ids: readonly string[], allowed: readonly string[]) {
  return new Set(ids).size === ids.length && ids.every((id) => allowed.includes(id));
}

function validStarterFiles(files: PracticeSpec["starterFiles"]): boolean {
  const paths = new Set<string>();
  let bytes = 0;
  for (const { path, text } of files) {
    const key = path.normalize("NFC").toLowerCase();
    if (key.split("/").some((part) =>
      Buffer.byteLength(part) > 255 || /[ .]$/.test(part) || /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/.test(part),
    )) return false;
    // Reject file-vs-directory collisions as well as duplicate filenames.
    if ([...paths].some((prior) => key === prior || key.startsWith(prior + "/") || prior.startsWith(key + "/"))) return false;
    paths.add(key);
    const size = Buffer.byteLength(text);
    bytes += size;
    if (size > MAX_STARTER_FILE_BYTES || bytes > MAX_STARTER_BYTES) return false;
  }
  return true;
}

function validCases(cases: readonly PracticeSpec["examples"][number][]): boolean {
  const ids = new Set<string>();
  const inputs = new Set<string>();
  let bytes = 0;
  for (const { id, input, expected } of cases) {
    const inputBytes = Buffer.byteLength(input);
    const expectedBytes = Buffer.byteLength(expected);
    bytes += inputBytes + expectedBytes;
    if (ids.has(id) || inputs.has(input) || inputBytes > MAX_CASE_FIELD_BYTES || expectedBytes > MAX_CASE_FIELD_BYTES || bytes > MAX_CASE_BYTES) return false;
    ids.add(id);
    inputs.add(input);
  }
  return true;
}

export class PracticeError extends Error {
  readonly code = "INVALID_PRACTICE_SPEC";
  constructor() {
    super("INVALID_PRACTICE_SPEC");
    this.name = "PracticeError";
  }
}

/** Keep assessment orchestration independent of the replaceable practice format producer. */
export function buildChapterPractice(chapter: PracticeChapter, adapter: PracticeAdapter = defaultPracticeAdapter): {
  exercise: PublicExercise;
  privateSet: PrivatePracticeSet;
} {
  try {
    const identity = PracticeAdapterIdentitySchema.parse({ id: adapter.id, version: adapter.version });
    // Explicitly project so calling with a draft/curriculum chapter never supplies mastery or note data.
    const candidate = adapter.build({ id: chapter.id, conceptIds: [...chapter.conceptIds], objectiveIds: [...chapter.objectiveIds] });
    const spec = PracticeSpecSchema.parse(candidate);
    if (spec.chapterId !== chapter.id || spec.adapter.id !== identity.id || spec.adapter.version !== identity.version
      || !uniqueSubset(spec.conceptIds, chapter.conceptIds) || !uniqueSubset(spec.objectiveIds, chapter.objectiveIds)
      || !validStarterFiles(spec.starterFiles) || !validCases([...spec.examples, ...spec.hiddenCases])
      // The adapter can add format-specific gates but cannot loosen or mutate the accepted data.
      || adapter.validate(structuredClone(spec)) !== true) throw new PracticeError();

    // Opaque reference, not a commitment that enables guessing low-entropy answers.
    const hiddenSetId = digestJson([spec.chapterId, spec.id, spec.adapter]);
    return {
      exercise: {
        schemaVersion: SCHEMA_VERSION,
        id: spec.id,
        chapterId: spec.chapterId,
        adapter: spec.adapter,
        conceptIds: spec.conceptIds,
        objectiveIds: spec.objectiveIds,
        problem: spec.problem,
        deliverable: spec.deliverable,
        language: spec.language,
        starterFiles: spec.starterFiles,
        examples: spec.examples,
        criteria: spec.criteria,
        hiddenSetId,
      },
      privateSet: {
        schemaVersion: SCHEMA_VERSION,
        id: hiddenSetId,
        chapterId: spec.chapterId,
        practiceId: spec.id,
        hiddenCases: spec.hiddenCases,
      },
    };
  } catch {
    // Adapter failures and wire diagnostics can contain arbitrary text.
    throw new PracticeError();
  }
}

const defaultIdentity = { id: "provisional-practice", version: 1 } as const;

type ExerciseContent = Pick<PracticeSpec, "problem" | "starterFiles" | "examples" | "hiddenCases" | "criteria">;

function classifyAccess(): ExerciseContent {
  return {
    problem: "도서 대출 서비스의 요청을 분류하세요. 조회 요청은 GET과 리소스 URI를 사용하고, 다른 서비스의 데이터 변경은 저장소에 직접 접근하지 말고 소유 서비스에 요청하세요.",
    starterFiles: [{ path: "solution.mjs", text: "export function decide({ action, requester, owner, resource }) {\n  // Return the decision string described in the examples.\n  return '';\n}\n" }],
    examples: [{ id: "read-example", input: '{"action":"read","requester":"loans","owner":"loans","resource":"loan-24"}', expected: "GET /resources/loan-24" }],
    hiddenCases: [
      { id: "update-other-owner", input: '{"action":"update","requester":"notices","owner":"members","resource":"member-71"}', expected: "delegate:members" },
      { id: "update-local-owner", input: '{"action":"update","requester":"loans","owner":"loans","resource":"loan-89"}', expected: "local:loans" },
    ],
    criteria: ["조회는 `GET /resources/<resource>`를 반환한다.", "다른 소유자의 데이터 변경은 `delegate:<owner>`를 반환한다.", "같은 소유자의 변경은 `local:<owner>`를 반환한다."],
  };
}

function classifyIsolation(): ExerciseContent {
  return {
    problem: "두 서비스의 DB 구성을 점검하세요. 호스트가 같더라도 전용 테이블과 서로 다른 계정이면 경계가 유지될 수 있습니다. 같은 호스트에서 테이블이나 계정을 공유하면 경계 위반으로 분류하세요.",
    starterFiles: [{ path: "solution.mjs", text: "export function decide({ first, second }) {\n  // Each configuration supplies host, table, and account.\n  return '';\n}\n" }],
    examples: [{ id: "separate-example", input: '{"first":{"host":"db1","table":"loans","account":"loan-app"},"second":{"host":"db1","table":"members","account":"member-app"}}', expected: "isolated" }],
    hiddenCases: [
      { id: "shared-account", input: '{"first":{"host":"db2","table":"alerts","account":"app"},"second":{"host":"db2","table":"events","account":"app"}}', expected: "boundary-violation" },
      { id: "shared-table", input: '{"first":{"host":"db3","table":"events","account":"alerts-app"},"second":{"host":"db3","table":"events","account":"events-app"}}', expected: "boundary-violation" },
    ],
    criteria: ["호스트가 같고 테이블이나 계정이 같으면 `boundary-violation`을 반환한다.", "나머지 구성은 `isolated`를 반환한다."],
  };
}

function classifyConcepts(chapter: PracticeChapter): ExerciseContent {
  return {
    problem: "학습 기록에서 이 장에서 다루는 개념을 골라내세요.",
    starterFiles: [{ path: "solution.mjs", text: `const chapterConcepts = ${JSON.stringify(chapter.conceptIds)};\nexport function decide(concepts) {\n  // Return only chapter concept IDs.\n  return [];\n}\n` }],
    examples: [{ id: "known-example", input: JSON.stringify(chapter.conceptIds.slice(0, 1)), expected: JSON.stringify(chapter.conceptIds.slice(0, 1)) }],
    hiddenCases: [{ id: "duplicate-input", input: JSON.stringify(["", ...chapter.conceptIds, chapter.conceptIds[0]]), expected: JSON.stringify(chapter.conceptIds) }],
    criteria: ["이 장에 속한 개념 ID만 반환한다.", "첫 발견 순서를 유지하고 중복을 제거한다."],
  };
}

export const defaultPracticeAdapter: PracticeAdapter = {
  ...defaultIdentity,
  build(chapter): PracticeSpec {
    const content = chapter.conceptIds.every((id) => id === "rest" || id === "data-boundary")
      ? classifyAccess()
      : chapter.conceptIds.every((id) => id === "shared-database" || id === "db-access-control")
        ? classifyIsolation() : classifyConcepts(chapter);
    return {
      schemaVersion: SCHEMA_VERSION,
      id: `practice-${digestJson(chapter.id).slice(0, 24)}`,
      chapterId: chapter.id,
      adapter: defaultIdentity,
      conceptIds: [...chapter.conceptIds],
      objectiveIds: [...chapter.objectiveIds],
      language: "javascript",
      deliverable: "solution.mjs의 decide 함수를 완성하세요.",
      ...content,
    };
  },
  validate(spec) {
    return spec.language === "javascript" && spec.starterFiles.some(({ path }) => path === "solution.mjs");
  },
};

export function runPractice(_spec: PracticeSpec | PublicExercise, _submission: unknown): { status: "not_implemented" } {
  return { status: "not_implemented" };
}
