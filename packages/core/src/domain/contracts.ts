import { z } from "zod";
import {
  AssessmentProposalSchema, AssessmentProviderInputSchema, AssessmentsSchema, QuizSchema,
} from "./assessment.js";
import { PracticeSpecSchema, PublicExerciseSchema } from "./practice.js";
import {
  LocalApiCreateJobSchema, LocalApiErrorSchema, LocalApiExerciseRunSchema, LocalApiExerciseSubmissionSchema,
  LocalApiHealthSchema, LocalApiJobsSchema, LocalApiLessonSchema, LocalApiOutlineSchema, LocalApiPacksSchema,
  LocalApiProgressSchema, LocalApiPublishApprovalSchema, LocalApiQuizAnswersSchema, LocalApiQuizAttemptsSchema,
  LocalApiQuizGradeSchema, LocalApiStepReadSchema, LocalApiTextbookSchema,
} from "./local-api.js";
import { CreateJobRequestSchema, CreatedJobSchema, GenerationJobSchema, TextbookContentSchema } from "./job.js";
import { CheckpointMetaSchema } from "./checkpoint-meta.js";
import { CurriculumSchema } from "./curriculum.js";
import { DraftProposalSchema, DraftProviderInputSchema, DraftsSchema } from "./drafts.js";
import { LearnerProfileSchema } from "./profile.js";
import { OutlineProposalSchema, OutlineProviderInputSchema } from "./outline-proposal.js";
import { PublishIntentSchema, PublishReceiptSchema } from "./publish.js";
import { BibliographySchema, TextbookManifestSchema } from "./textbook.js";
import { GenerateRequestSchema } from "./request.js";
import { SourcePackSchema } from "./source-pack.js";
import { VaultIndexSchema } from "./vault-index.js";
import { VerificationReportSchema } from "./verification.js";
import {
  ConceptSchema,
  IdSchema,
  MasteryEvidenceSchema,
  MasterySchema,
  UserKnowledgeSchema,
} from "./wire.js";

export const wireSchemas = {
  id: IdSchema,
  concept: ConceptSchema,
  "mastery-evidence": MasteryEvidenceSchema,
  mastery: MasterySchema,
  "user-knowledge": UserKnowledgeSchema,
  request: GenerateRequestSchema,
  "source-pack": SourcePackSchema,
  "outline-provider-input": OutlineProviderInputSchema,
  "outline-proposal": OutlineProposalSchema,
  "checkpoint-meta": CheckpointMetaSchema,
  profile: LearnerProfileSchema,
  curriculum: CurriculumSchema,
  "draft-provider-input": DraftProviderInputSchema,
  "draft-proposal": DraftProposalSchema,
  drafts: DraftsSchema,
  "verification-report": VerificationReportSchema,
  "assessment-provider-input": AssessmentProviderInputSchema,
  "assessment-proposal": AssessmentProposalSchema,
  quiz: QuizSchema,
  "practice-spec": PracticeSpecSchema,
  "public-exercise": PublicExerciseSchema,
  assessments: AssessmentsSchema,
  bibliography: BibliographySchema,
  "textbook-manifest": TextbookManifestSchema,
  "publish-intent": PublishIntentSchema,
  "publish-receipt": PublishReceiptSchema,
  "vault-index": VaultIndexSchema,
  "create-job-request": CreateJobRequestSchema,
  "created-job": CreatedJobSchema,
  "generation-job": GenerationJobSchema,
  "textbook-content": TextbookContentSchema,
  "local-api-health": LocalApiHealthSchema,
  "local-api-packs": LocalApiPacksSchema,
  "local-api-create-job": LocalApiCreateJobSchema,
  "local-api-jobs": LocalApiJobsSchema,
  "local-api-outline": LocalApiOutlineSchema,
  "local-api-publish-approval": LocalApiPublishApprovalSchema,
  "local-api-lesson": LocalApiLessonSchema,
  "local-api-progress": LocalApiProgressSchema,
  "local-api-step-read": LocalApiStepReadSchema,
  "local-api-exercise-run": LocalApiExerciseRunSchema,
  "local-api-exercise-submission": LocalApiExerciseSubmissionSchema,
  "local-api-textbook": LocalApiTextbookSchema,
  "local-api-quiz-answers": LocalApiQuizAnswersSchema,
  "local-api-quiz-grade": LocalApiQuizGradeSchema,
  "local-api-quiz-attempts": LocalApiQuizAttemptsSchema,
  "local-api-error": LocalApiErrorSchema,
};

export function exportWireSchema(schema: z.ZodType) {
  return z.toJSONSchema(schema, { target: "draft-2020-12", io: "input" });
}
