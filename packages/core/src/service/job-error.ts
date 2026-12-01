export class JobServiceError extends Error {
  constructor(readonly code: "NOT_FOUND" | "NOT_READY" | "INVALID_JOB" | "INVALID_REQUEST"
    | "NOT_RETRYABLE" | "INVALID_ANSWERS" | "QUIZ_NOT_FOUND") {
    super(code);
    this.name = "JobServiceError";
  }
}
