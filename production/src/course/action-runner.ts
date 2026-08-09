import { failure, type Result } from "../shared/result.js"
import type { CourseAction, CourseError, TerminalCommandWriter } from "../shared/course-contracts.js"

export function runCourseAction(
  action: CourseAction,
  terminal: TerminalCommandWriter,
): Result<null, CourseError> {
  const result = terminal.write(`${action.command}\n`)
  return result.ok
    ? result
    : failure({ code: "INVALID_MANIFEST", message: result.error.message })
}
