import type { EnvironmentService } from "../environment/environment-service.js"
import type { WorkspaceTemplateService } from "../workspace/workspace-template.js"
import type { ServiceHandler } from "./register-handlers.js"
import { validateWorkspaceInitializeTemplate } from "./validate.js"

type EnvironmentMember = "environment.inspect" | "workspace.initializeTemplate"

export type EnvironmentHandlers = Readonly<Record<EnvironmentMember, ServiceHandler>>

export function createEnvironmentHandlers(options: {
  readonly environment: EnvironmentService
  readonly templates: WorkspaceTemplateService
}): EnvironmentHandlers {
  return {
    "environment.inspect": async () => options.environment.inspect(),
    "workspace.initializeTemplate": async (input) => {
      const parsed = validateWorkspaceInitializeTemplate(input)
      return parsed.ok ? options.templates.initialize(parsed.value) : parsed
    },
  }
}
