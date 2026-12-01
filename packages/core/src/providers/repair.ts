export const MAX_REPAIR_ISSUES = 8;
export const MAX_REPAIR_PATH = 8;

export const repairIssueCodes = [
  "NON_TEXT", "INVALID_JSON", "RESPONSE_TOO_LARGE", "INVALID_TYPE", "INVALID_VALUE",
  "OUT_OF_BOUNDS", "UNRECOGNIZED_FIELD", "INVALID_SHAPE",
] as const;

export const repairFields = {
  outline: ["title", "chapters", "prerequisiteChapters", "sections", "conceptId", "objectiveId", "activity"],
  draft: ["chapterId", "sections", "id", "blocks", "kind", "factId", "sourceId", "locator", "statement", "prompt"],
  assess: ["chapterId", "items", "objectiveId", "question", "options", "correctIndex", "claimIds"],
} as const;
