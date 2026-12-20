import { CreatedAgentType } from "@/components/ui/custom/agents/CreateAgent";
import { composio } from "./composio";
import { AgentConfig, db } from "@/db";
import { eq } from "drizzle-orm";
import { NON_COMPOSIO_TOOLS } from "./custom-tools";

function normalizeToolkits(rawTools: unknown): string[] {
  let raw: unknown = rawTools;

  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      raw = [];
    }
  }

  if (!Array.isArray(raw)) return [];

  const slugs = raw
    .map((item: any) => {
      const value =
        typeof item === "string"
          ? item
          : item?.slug ?? item?.toolkit ?? item?.name ?? item?.id;

      if (typeof value !== "string") return null;

      const trimmed = value.trim();
      if (!trimmed) return null;

      // Individual tool name like GMAIL_SEND_EMAIL -> toolkit "gmail"
      if (/^[A-Z0-9]+(_[A-Z0-9]+)+$/.test(trimmed)) {
        return trimmed.split("_")[0].toLowerCase();
      }

      // Display name like "Google Calendar" -> "googlecalendar"
      return trimmed.toLowerCase().replace(/[\s_-]+/g, "");
    })
    .filter((slug): slug is string => typeof slug === "string" && slug.length > 0)
    .filter((slug) => !NON_COMPOSIO_TOOLS.has(slug));

  return Array.from(new Set(slugs));
}

export async function getOrCreateAgentSession(
  agentConfig: CreatedAgentType,
  userEmail: string
) {
  try {
    if (!userEmail) {
      throw new Error("userEmail is undefined or empty");
    }

    // 1. Try to reuse a previously saved session.
    //    If it is stale or invalid, fall through and create a fresh one.
    if (
      agentConfig?.composioSessionID &&
      agentConfig.composioSessionID !== "undefined"
    ) {
      try {
        return await composio.use(agentConfig.composioSessionID);
      } catch (err) {
        console.warn(
          "Saved Composio session could not be reused, creating a new one:",
          (err as any)?.message ?? err
        );
      }
    }

    // 2. Build a clean toolkits array.
    const toolkits = normalizeToolkits(agentConfig?.tools);

    console.log("RAW tools:", JSON.stringify(agentConfig?.tools));
    console.log("Toolkits sent to Composio:", toolkits);

    // 3. Create the session (omit `toolkits` entirely when empty).
    const session = await composio.sessions.create(userEmail, {
      ...(toolkits.length > 0 ? { toolkits } : {}),
    });

    await SaveComposioSessionID(agentConfig.agentId, session);
    return session;
  } catch (err: any) {
    console.error(
      "COMPOSIO REAL ERROR:",
      JSON.stringify(err?.cause ?? err?.data ?? { message: err?.message }, null, 2)
    );
    console.error(err?.stack);
    throw err;
  }
}

/**
 * Call this from your PUT /api/agent/configure route whenever an agent's
 * tools change, so the next request creates a session with the new toolkits.
 */
export async function clearComposioSessionID(agentId: string) {
  await db
    .update(AgentConfig)
    .set({ composioSessionID: null })
    .where(eq(AgentConfig.agentId, agentId));
}

const SaveComposioSessionID = async (agentId: string, session: any) => {
  const id = session?.sessionId || session?.id;
  if (!id) return;

  const result = await db
    .update(AgentConfig)
    .set({
      composioSessionID: id,
    })
    .where(eq(AgentConfig.agentId, agentId));

  console.log("Saved Composio Session:", result);
};