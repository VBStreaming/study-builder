import { AssessmentProviderInputSchema, objectiveQuizQuestion } from "../domain/assessment.js";
import type { AssessmentProposal, AssessmentProviderInput } from "../domain/assessment.js";
import { DraftProviderInputSchema } from "../domain/drafts.js";
import type { DraftProposal, DraftProviderInput } from "../domain/drafts.js";
import { OutlineProviderInputSchema } from "../domain/outline-proposal.js";
import type { OutlineProposal, OutlineProviderInput } from "../domain/outline-proposal.js";
import { normalizeReviewedText } from "../domain/verification.js";
import type { MasteryLevel } from "../domain/wire.js";
import { ProviderFault } from "./port.js";
import type { Provider } from "./port.js";

const projectLabels = {
  "loan-service": "대출 서비스",
  "service-api": "서비스 API",
  "batch-job": "배치 작업",
} as const;

const reviewPrompts: Record<MasteryLevel, readonly [string, string]> = {
  known: ["핵심을 한 문장으로 요약해 봅니다.", "이미 아는 내용을 짧게 복습합니다."],
  partial: ["익숙한 예와 비교해서 빈틈을 찾습니다.", "이전에 배운 개념에서 이어지는 점을 찾습니다."],
  unknown: ["기초 용어부터 예를 들어 살펴봅니다.", "작은 예부터 시작해 개념을 설명합니다."],
};

function contextScenario(context: OutlineProviderInput["context"]): string {
  const contextTags = context === undefined ? [] : [...new Set([...context.stack, ...context.infra])].sort();
  const settings = contextTags.length === 0 ? "" : ` (${contextTags.join(", ")})`;
  return context === undefined ? "" : ` 가상 프로젝트: ${projectLabels[context.projectKind]}${settings}.`;
}

function outline(input: OutlineProviderInput, variant: 0 | 1): OutlineProposal {
  const { chapters, sectionsPerChapter } = input.caps;
  const levels = new Map(input.knowledge.map(({ conceptId, level }) => [conceptId, level]));
  const scenario = contextScenario(input.context);
  const sections = input.concepts.flatMap(({ id, label }) => {
    const objective = input.objectives.find(({ conceptIds }) => conceptIds.includes(id));
    if (objective === undefined) return [];
    const level = levels.get(id) ?? "unknown";
    return [{
      title: label,
      conceptId: id,
      objectiveId: objective.id,
      activity: `${label}: ${reviewPrompts[level][variant]}${scenario}`,
    }];
  }).slice(0, chapters * sectionsPerChapter);
  if (sections.length === 0) throw new ProviderFault("INVALID_PROVIDER_INPUT");

  const proposal: OutlineProposal = { title: `${input.topic} 학습 안내`, chapters: [] };
  for (let i = 0; i < sections.length; i += sectionsPerChapter) {
    const chapterSections = sections.slice(i, i + sectionsPerChapter);
    proposal.chapters.push({
      title: chapterSections[0].title,
      ...(i === 0 ? {} : { prerequisiteChapters: [proposal.chapters.length] }),
      sections: chapterSections,
    });
  }
  return proposal;
}

function draft(input: DraftProviderInput, variant: 0 | 1): DraftProposal {
  const scenario = contextScenario(input.context);
  return {
    chapterId: input.chapterId,
    sections: input.sections.map(({ id, conceptId, level, conceptLabel }, index) => {
      const fact = input.facts.find((candidate) => candidate.conceptId === conceptId);
      const blocks: DraftProposal["sections"][number]["blocks"] = [
        ...(fact ? [{ kind: "claim" as const, factId: fact.id, sourceId: fact.sourceId, statement: fact.statement }] : []),
        { kind: "illustration", prompt: `${conceptLabel}: ${reviewPrompts[level][variant]}${scenario}` },
      ];
      if (input.chapterId === "chapter-2" && index === 0 && (conceptId === "shared-database" || conceptId === "data-boundary")) {
        blocks.push({
          kind: "illustration",
          prompt: "[리소스 복습](./chapter-1.md)에서 배운 예를 떠올리고, [추가로 연습할 질문을 하나 적어 보세요](./missing.md).",
        });
      }
      return {
        id, blocks,
      };
    }),
  };
}

function assess({ chapterId, objectives, context }: AssessmentProviderInput, variant: 0 | 1): AssessmentProposal {
  const scenario = contextScenario(context);
  return {
    chapterId,
    items: objectives.map(({ id, outcome, level = "unknown", claims: [fact, ...otherFacts] }) => {
      const reviewed = new Set([fact, ...otherFacts].map(({ statement }) => normalizeReviewedText(statement).toLowerCase()));
      let distractor = "배운 개념과 무관하므로 판단할 수 없다.";
      while (reviewed.has(distractor)) distractor += " 확인이 필요하다.";
      const review = level === "unknown" ? "" : ` ${reviewPrompts[level][variant]}`;
      return {
        objectiveId: id,
        question: `${objectiveQuizQuestion(outcome)}${review}${scenario}`,
        options: variant === 0 ? [fact.statement, distractor] : [distractor, fact.statement],
        correctIndex: variant,
        claimIds: [fact.id],
      };
    }),
  };
}

/** Offline, deterministic mock; only validated stage projections are consumed. */
export function createMockProvider(seed = 0): Provider {
  if (!Number.isSafeInteger(seed)) throw new ProviderFault("INVALID_PROVIDER_INPUT");

  return {
    async generate(request, signal) {
      if (signal?.aborted) throw new ProviderFault("PROVIDER_ABORTED");
      if (!Number.isSafeInteger(request.promptVersion) || request.promptVersion < 1) {
        throw new ProviderFault("INVALID_PROVIDER_INPUT");
      }

      const variant = (Math.abs(seed % 2) ^ (request.promptVersion % 2)) === 0 ? 0 : 1;
      switch (request.stage) {
        case "outline": {
          const parsed = OutlineProviderInputSchema.safeParse(request.input);
          if (!parsed.success) throw new ProviderFault("INVALID_PROVIDER_INPUT");
          return JSON.stringify(outline(parsed.data, variant));
        }
        case "draft": {
          const parsed = DraftProviderInputSchema.safeParse(request.input);
          if (!parsed.success) throw new ProviderFault("INVALID_PROVIDER_INPUT");
          return JSON.stringify(draft(parsed.data, variant));
        }
        case "assess": {
          const parsed = AssessmentProviderInputSchema.safeParse(request.input);
          if (!parsed.success) throw new ProviderFault("INVALID_PROVIDER_INPUT");
          return JSON.stringify(assess(parsed.data, variant));
        }
        default: throw new ProviderFault("INVALID_PROVIDER_INPUT");
      }
    },
  };
}
