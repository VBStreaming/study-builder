import type { CurriculumChapter } from "./curriculum.js";
import type { SourcePack } from "./source-pack.js";

/** Only the selected reviewed pack defines concept IDs; note aliases and provider text never do. */
export class UnknownConceptError extends Error {
  readonly code = "UNKNOWN_CONCEPT_ID";
  readonly stage = "verification";
  constructor() {
    super("UNKNOWN_CONCEPT_ID");
    this.name = "UnknownConceptError";
  }
}

export function conceptDictionary(pack: SourcePack) {
  const dictionary = new Set(pack.concepts.map(({ id }) => id));
  const requireIds = (ids: readonly string[]) => {
    if (ids.some((id) => !dictionary.has(id))) throw new UnknownConceptError();
  };
  return {
    requireIds,
    requireChapters(chapters: readonly Pick<CurriculumChapter, "conceptIds" | "sections" | "mastery">[]) {
      for (const chapter of chapters) {
        requireIds(chapter.conceptIds);
        requireIds(chapter.mastery.evidence.map((e) => e.concept));
        for (const section of chapter.sections) {
          requireIds([section.conceptId, ...section.mastery.evidence.map((e) => e.concept)]);
        }
      }
    },
  };
}
