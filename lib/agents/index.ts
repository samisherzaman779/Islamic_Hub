/**
 * Agent orchestration layer
 * Orchestrator: RetrievalAgent → ScholarAgent → (Optional) ExplanationAgent
 */

export { runIslamicKnowledgeAgent, runIslamicChatPipeline } from "./orchestrator";
export type {
  OrchestratorOptions,
  IslamicChatPipelineOptions,
  IslamicChatPipelineResult,
} from "./orchestrator";
export { runScholarAgent } from "./scholar-agent";
export type { ScholarAgentOptions, ScholarAgentRunOptions, AnswerMode } from "./scholar-agent";
export { runRetrievalAgent } from "./retrieval-agent";
export { runExplanationAgent } from "./explanation-agent";
