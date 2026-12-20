import { tool } from "@openai/agents";
import { z } from "zod";
import { db, AgentRun } from "@/db";

export function makeScheduleTool(
  agentId: string,
  userEmail: string,
  timezone: string = "UTC"
) {
  return tool({
    name: "schedule_task",
    description:
      "Use this when the user wants something done LATER (like 'after 5 minutes'). Never do delayed tasks immediately.",
    parameters: z.object({
      delayMinutes: z.number().min(1).describe("Minutes from now"),
    }),
    execute: async ({ delayMinutes }) => {
      const runAt = new Date(Date.now() + delayMinutes * 60 * 1000);
      await db.insert(AgentRun).values({
        agentId,
        userEmail,
        scheduledFor: runAt,
        timezone,
        status: "scheduled",
      });
      return `Scheduled. It will run at ${runAt.toISOString()}.`;
    },
  });
}