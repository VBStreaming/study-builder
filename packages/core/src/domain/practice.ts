import { z } from "zod";
import { digestJson } from "../pipeline/canonical-json.js";
import { IdSchema, RelativePathSchema } from "./wire.js";

export const PracticeAdapterIdentitySchema = z.strictObject({
  id: IdSchema,
  version: z.int().min(1).max(10_000),
});

// Runtime shape of the team-owned contracts/v1/practice-spec.schema.json.
// JSON Schema defaults are annotations: preserve omitted optional fields.
const practicePath = z.string().min(1).max(200).regex(/^(?!\/)(?![A-Za-z]:)(?!.*(^|\/)\.\.(\/|$))(?!.*\\)[A-Za-z0-9._/-]+(?![\s\S])/);
const functionName = z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*(?![\s\S])/);
const ids = z.array(IdSchema);
const unique = (values: readonly string[]) => new Set(values).size === values.length;
const uniqueIds = ids.refine(unique).meta({ uniqueItems: true });
const requiredIds = ids.min(1).refine(unique).meta({ uniqueItems: true });
const practiceCase = z.strictObject({
  id: IdSchema,
  input: z.string().max(65_536),
  expected: z.string().max(65_536),
  compare: z.enum(["exact", "trim", "tokens", "json"]).optional(),
  conceptIds: uniqueIds.optional(),
  explanation: z.string().max(1000).optional(),
});
const shared = z.strictObject({
  id: IdSchema,
  chapterId: IdSchema,
  conceptIds: requiredIds,
  objectiveIds: requiredIds,
  title: z.string().min(1).max(120),
  problem: z.string().min(1).max(8000),
  deliverable: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("function"), entry: practicePath, functionName }),
    z.strictObject({ kind: z.literal("stdio"), entry: practicePath, functionName: functionName.optional() }),
    z.strictObject({ kind: z.literal("file"), entry: practicePath, functionName: functionName.optional() }),
  ]),
  language: z.enum(["java", "kotlin", "python", "typescript", "javascript", "go", "c", "cpp"]),
  runtime: z.strictObject({
    image: z.string(),
    buildCommandId: z.string().optional(),
  }),
  limits: z.strictObject({
    timeMs: z.int().min(100).max(10_000),
    memoryMb: z.int().min(32).max(1024),
    outputKb: z.int().min(1).max(1024).optional(),
    network: z.literal(false).optional(),
  }),
  starterFiles: z.array(z.strictObject({
    path: practicePath,
    content: z.string().max(65_536),
    editable: z.boolean().optional(),
  })).min(1).max(20),
  publicExamples: z.array(practiceCase).min(1).max(10),
  criteria: z.array(z.strictObject({
    id: IdSchema,
    description: z.string().min(1).max(300),
    measure: z.enum(["all_hidden_pass", "public_pass", "case_ratio", "manual_review"]),
    threshold: z.number().min(0).max(1).optional(),
    objectiveId: IdSchema.optional(),
  })).min(1).max(10),
  masteryFeedback: z.strictObject({
    onFailConceptState: z.enum(["review", "new"]).optional(),
    onPassConceptState: z.enum(["known", "review"]).optional(),
  }).optional(),
});

export const PracticeSpecSchema = shared.extend({
  schemaVersion: z.literal("practice-spec/1"),
  hiddenSet: z.strictObject({
    id: IdSchema,
    cases: z.array(practiceCase).min(1).max(50),
  }),
});
export const PublicExerciseSchema = shared.extend({
  schemaVersion: z.literal("practice-spec-public/1"),
  hiddenSetId: IdSchema,
  hiddenCaseCount: z.int().min(1).max(50),
  adapter: PracticeAdapterIdentitySchema,
});

export type PracticeSpec = z.infer<typeof PracticeSpecSchema>;
export type PublicExercise = z.infer<typeof PublicExerciseSchema>;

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

// Stricter local publication budgets than the interoperable format.
const MAX_STARTER_BYTES = 32 * 1024;
const MAX_STARTER_FILE_BYTES = 8 * 1024;
const MAX_CASE_FIELD_BYTES = 2 * 1024;
const MAX_CASE_BYTES = 32 * 1024;

function subset(ids: readonly string[], allowed: readonly string[]) {
  return ids.every((id) => allowed.includes(id));
}

function validStarterFiles(files: PracticeSpec["starterFiles"]): boolean {
  const paths = new Set<string>();
  let bytes = 0;
  for (const { path, content } of files) {
    if (!RelativePathSchema.safeParse(path).success) return false;
    const key = path.toLowerCase();
    if (key.split("/").some((part) =>
      part.startsWith(".") || /\.$/.test(part) || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/.test(part),
    )) return false;
    // File-vs-directory collisions are unsafe as well as duplicate filenames.
    if ([...paths].some((prior) => key === prior || key.startsWith(prior + "/") || prior.startsWith(key + "/"))) return false;
    paths.add(key);
    const size = Buffer.byteLength(content);
    bytes += size;
    if (size > MAX_STARTER_FILE_BYTES || bytes > MAX_STARTER_BYTES) return false;
  }
  return true;
}

function validCases(cases: PracticeSpec["publicExamples"], concepts: readonly string[]): boolean {
  if (!unique(cases.map(({ id }) => id)) || !unique(cases.map(({ input }) => input))) return false;
  let bytes = 0;
  for (const { input, expected, conceptIds, explanation } of cases) {
    const inputBytes = Buffer.byteLength(input);
    const expectedBytes = Buffer.byteLength(expected);
    bytes += inputBytes + expectedBytes + Buffer.byteLength(explanation ?? "");
    if (inputBytes > MAX_CASE_FIELD_BYTES || expectedBytes > MAX_CASE_FIELD_BYTES || bytes > MAX_CASE_BYTES
        || (conceptIds && !subset(conceptIds, concepts))) return false;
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

/** Validate local constraints in addition to the interoperable shape. */
export function validatePublicPractice(spec: PublicExercise | PracticeSpec, chapter: PracticeChapter): boolean {
  return spec.chapterId === chapter.id && subset(spec.conceptIds, chapter.conceptIds)
    && subset(spec.objectiveIds, chapter.objectiveIds)
    && validStarterFiles(spec.starterFiles) && spec.starterFiles.some(({ path }) => path === spec.deliverable.entry)
    && validCases(spec.publicExamples, spec.conceptIds)
    && unique(spec.criteria.map(({ id }) => id))
    && spec.criteria.every(({ objectiveId }) => objectiveId === undefined || spec.objectiveIds.includes(objectiveId))
    && IdSchema.safeParse(spec.runtime.image).success
    && (spec.runtime.buildCommandId === undefined || IdSchema.safeParse(spec.runtime.buildCommandId).success);
}

export function validateChapterPractice(spec: PracticeSpec, chapter: PracticeChapter): boolean {
  return validatePublicPractice(spec, chapter) && validCases([...spec.publicExamples, ...spec.hiddenSet.cases], spec.conceptIds);
}

export function publicPractice(spec: PracticeSpec, adapter: PublicExercise["adapter"]): PublicExercise {
  const { schemaVersion: _version, hiddenSet, ...fields } = spec;
  return {
    ...fields,
    schemaVersion: "practice-spec-public/1",
    adapter,
    hiddenSetId: hiddenSet.id,
    hiddenCaseCount: hiddenSet.cases.length,
  };
}

/** Keep assessment orchestration independent of the replaceable practice format producer. */
export function buildChapterPractice(chapter: PracticeChapter, adapter: PracticeAdapter = defaultPracticeAdapter): {
  exercise: PublicExercise;
  privateSet: PracticeSpec;
} {
  try {
    const identity = PracticeAdapterIdentitySchema.parse({ id: adapter.id, version: adapter.version });
    // Never give the adapter mastery or note data.
    const candidate = adapter.build({ id: chapter.id, conceptIds: [...chapter.conceptIds], objectiveIds: [...chapter.objectiveIds] });
    const spec = PracticeSpecSchema.parse(candidate);
    if (!validateChapterPractice(spec, chapter)
      // The adapter can add format gates but cannot loosen or mutate accepted data.
      || adapter.validate(structuredClone(spec)) !== true) throw new PracticeError();

    return { exercise: publicPractice(spec, identity), privateSet: spec };
  } catch {
    // Adapter failures and wire diagnostics can contain arbitrary text.
    throw new PracticeError();
  }
}

const defaultIdentity = { id: "mock-practice-v1", version: 1 } as const;
type ExerciseContent = Pick<PracticeSpec, "title" | "problem" | "starterFiles" | "publicExamples"> & {
  hiddenCases: PracticeSpec["hiddenSet"]["cases"];
  criteria: string[];
};

function classifyAccess(): ExerciseContent {
  return {
    title: "요청 경로 선택",
    problem: "도서 대출 서비스의 요청을 분류하세요. 조회 요청은 GET과 리소스 URI를 사용하고, 다른 서비스의 데이터 변경은 저장소에 직접 접근하지 말고 소유 서비스에 요청하세요.",
    starterFiles: [{ path: "solution.mjs", content: "export function decide({ action, requester, owner, resource }) {\n  // Return the decision string described in the examples.\n  return '';\n}\n" }],
    publicExamples: [{ id: "read-example", input: '{"action":"read","requester":"loans","owner":"loans","resource":"loan-24"}', expected: "GET /resources/loan-24" }],
    hiddenCases: [
      { id: "update-other-owner", input: '{"action":"update","requester":"notices","owner":"members","resource":"member-71"}', expected: "delegate:members" },
      { id: "update-local-owner", input: '{"action":"update","requester":"loans","owner":"loans","resource":"loan-89"}', expected: "local:loans" },
    ],
    criteria: ["조회는 `GET /resources/<resource>`를 반환한다.", "다른 소유자의 데이터 변경은 `delegate:<owner>`를 반환한다.", "같은 소유자의 변경은 `local:<owner>`를 반환한다."],
  };
}

function classifyIsolation(): ExerciseContent {
  return {
    title: "데이터베이스 경계 점검",
    problem: "두 서비스의 DB 구성을 점검하세요. 호스트가 같더라도 전용 테이블과 서로 다른 계정이면 경계가 유지될 수 있습니다. 같은 호스트에서 테이블이나 계정을 공유하면 경계 위반으로 분류하세요.",
    starterFiles: [{ path: "solution.mjs", content: "export function decide({ first, second }) {\n  // Each configuration supplies host, table, and account.\n  return '';\n}\n" }],
    publicExamples: [{ id: "separate-example", input: '{"first":{"host":"db1","table":"loans","account":"loan-app"},"second":{"host":"db1","table":"members","account":"member-app"}}', expected: "isolated" }],
    hiddenCases: [
      { id: "shared-account", input: '{"first":{"host":"db2","table":"alerts","account":"app"},"second":{"host":"db2","table":"events","account":"app"}}', expected: "boundary-violation" },
      { id: "shared-table", input: '{"first":{"host":"db3","table":"events","account":"alerts-app"},"second":{"host":"db3","table":"events","account":"events-app"}}', expected: "boundary-violation" },
    ],
    criteria: ["호스트가 같고 테이블이나 계정이 같으면 `boundary-violation`을 반환한다.", "나머지 구성은 `isolated`를 반환한다."],
  };
}

function classifyConcepts(chapter: PracticeChapter): ExerciseContent {
  return {
    title: "장 개념 선택",
    problem: "학습 기록에서 이 장에서 다루는 개념을 골라내세요.",
    starterFiles: [{ path: "solution.mjs", content: `const chapterConcepts = ${JSON.stringify(chapter.conceptIds)};\nexport function decide(concepts) {\n  // Return only chapter concept IDs.\n  return [];\n}\n` }],
    publicExamples: [{ id: "known-example", input: JSON.stringify(chapter.conceptIds.slice(0, 1)), expected: JSON.stringify(chapter.conceptIds.slice(0, 1)) }],
    hiddenCases: [{ id: "duplicate-input", input: JSON.stringify(["", ...chapter.conceptIds, chapter.conceptIds[0]]), expected: JSON.stringify(chapter.conceptIds) }],
    criteria: ["이 장에 속한 개념 ID만 반환한다.", "첫 발견 순서를 유지하고 중복을 제거한다."],
  };
}

export const defaultPracticeAdapter: PracticeAdapter = {
  ...defaultIdentity,
  build(chapter): PracticeSpec {
    const { hiddenCases, criteria, ...content } = chapter.conceptIds.every((id) => id === "rest" || id === "data-boundary")
      ? classifyAccess()
      : chapter.conceptIds.every((id) => id === "shared-database" || id === "db-access-control")
        ? classifyIsolation() : classifyConcepts(chapter);
    const id = `practice-${digestJson(chapter.id).slice(0, 24)}`;
    return {
      schemaVersion: "practice-spec/1",
      id,
      chapterId: chapter.id,
      conceptIds: [...chapter.conceptIds],
      objectiveIds: [...chapter.objectiveIds],
      language: "javascript",
      deliverable: { kind: "function", entry: "solution.mjs", functionName: "decide" },
      runtime: { image: "node-24" },
      limits: { timeMs: 2000, memoryMb: 256, network: false },
      hiddenSet: { id: `${id}-hidden`, cases: hiddenCases },
      criteria: criteria.map((description, index) => ({ id: `criterion-${index + 1}`, description, measure: "manual_review" })),
      ...content,
    };
  },
  validate(spec) {
    return spec.language === "javascript" && spec.deliverable.kind === "function";
  },
};

export function runPractice(_spec: PracticeSpec | PublicExercise, _submission: unknown): { status: "not_implemented" } {
  return { status: "not_implemented" };
}
