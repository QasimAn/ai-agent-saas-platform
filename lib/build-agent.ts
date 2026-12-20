import { CreatedAgentType } from "@/components/ui/custom/agents/CreateAgent";
import { getOrCreateAgentSession } from "./get-agent-composio-session";

import OpenAI from "openai";
import { Agent, setDefaultOpenAIClient, setOpenAIAPI, setTracingDisabled } from "@openai/agents";
import { browserbaseResearchTool } from "./browserbase-tool";
import { makeScheduleTool } from "./schedule-tool";

const geminiClient = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

setDefaultOpenAIClient(geminiClient);
setOpenAIAPI("chat_completions");
setTracingDisabled(true);

export async function buildAgent(agentConfig:CreatedAgentType, 
    userEmail: string,
) {
    const session = await getOrCreateAgentSession(agentConfig, userEmail)
    const composioTools = await session.tools();
    // const limitedTools = composioTools.slice(0, 10);

const instructions = `

Role: ${agentConfig?.description},

Instructions:
${agentConfig.instructions}

Primary Objective:
${agentConfig.objective}

Skills:
${agentConfig.skills ?? ''}

Response Rendering Rules:
- Use the configured output format for normal text answers: ${agentConfig.outputFormat || "markdown"}.
- When the user asks for UI, UX, layout, HTML, a component, a page, or visual design, return valid HTML.
- Put that complete snippet inside one fenced html code block (html ... ).
- For visual UI responses, do not return Markdown-only. You must include HTML/CSS.
- Inline CSS in a <style> tag is allowed and recommended for layout and styling.

Browser Research Rules:
- Use browser_research when the user explicitly asks to search or browse the internet.
- Use browser_research for current prices, availability, comparisons, news, and other live facts.
- Do not claim that pricing is current unless browser_research verified it.
- Include the source URLs returned by browser_research in the final answer.
- Clearly distinguish verified facts from conclusions or recommendations.
- Browser research is read-only. Never use it to purchase, log in, submit forms, upload files, download files, or modify external systems.
- web_search is not available. Use browser_research for any web search.

Use only the available tools when needed.
Do not claim that an action succeeded unless the tool result confirms it.
Ask for confirmation before destructive or high-risk actions.

Scheduling Rules:
- If the user wants something done later, you MUST call schedule_task.
- Never do a delayed task immediately.
- Only say "scheduled" if schedule_task succeeded.

Required Output Format:
${agentConfig?.outputFormat}

    Use only the available tools when needed.
    Do not claim that an action succeeded unless the tool result confirms it.
    Ask for confirmation before destructive or high-risk actions.
`.trim()
; 
    return new Agent({
      name: agentConfig.name,
      model: process.env.GEMINI_MODEL!,
      instructions,
      tools: [...composioTools, browserbaseResearchTool, makeScheduleTool(agentConfig.agentId, userEmail)],
    })
}