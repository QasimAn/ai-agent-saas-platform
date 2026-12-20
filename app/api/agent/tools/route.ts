import { AgentConfig, db } from "@/db";
import { eq } from "drizzle-orm";
import { getOrCreateAgentSession } from "@/lib/get-agent-composio-session";
import { currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    const searchParams= req.nextUrl.searchParams;
    const agentID= searchParams.get('agentId')

    const user=await currentUser();
    if(!user)
    {
        return NextResponse.json({ error: "Unauthorized user" }, { status: 401 })
    }

    //Fetch Agent Config

    const result = await db.select().from(AgentConfig)
    .where(eq(AgentConfig.agentId,agentID??''));

   const agentConfig = result[0];
if (!agentConfig) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
}

    const normalizeTools = (raw: unknown): string[] =>
    (Array.isArray(raw) ? raw : [])
        .map((t: any) => (typeof t === "string" ? t : t?.slug ?? t?.name))
        .filter((t): t is string => typeof t === "string" && t.length > 0);

let allowedTools: string[] = [];
if (typeof agentConfig.tools === "string") {
    try {
        allowedTools = normalizeTools(JSON.parse(agentConfig.tools));
    } catch (e) {
        console.error("tools JSON parse failed", e);
    }
} else {
    allowedTools = normalizeTools(agentConfig.tools);
}

    const session = await getOrCreateAgentSession(
        agentConfig as any,
        user?.primaryEmailAddress?.emailAddress ?? ""
    );
    const toolkitsResult = await session.toolkits();
    const normalizeSlug = (s: string) => s.toLowerCase().replace(/[\s_-]+/g, "");
    const tools = allowedTools.map((slug: string) => {
        const toolkit = toolkitsResult.items.find(
  (item: any) => normalizeSlug(item.slug) === normalizeSlug(slug)
        );
        return {
            slug,
            name: toolkit?.name || slug,
            logo: toolkit?.logo || "",
            connect: toolkit?.connection?.isActive ?? false,
            connectedAccountId:
                toolkit?.connection?.connectedAccount?.id ?? null,
        };
    });

    return NextResponse.json(tools);
}