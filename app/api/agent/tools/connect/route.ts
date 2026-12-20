import { getOrCreateAgentSession } from "@/lib/get-agent-composio-session"; // Verify exact filename in your lib folder
import { currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db"; // Verify your Drizzle db import path
import { AgentConfig } from "@/db/schema"; // Verify your schema import path
import { eq } from "drizzle-orm";
import { composio } from "@/lib/composio";

export async function POST(req: NextRequest) {
    console.log('CONNECT ROUTE HIT');
    const { toolSlug, agentId } = await req.json();
    const user = await currentUser();

    if (!user) {
        return NextResponse.json({ 'error': 'Unauthorized User' }, { status: 401 });
    }

    const agentConfig = await db.select().from(AgentConfig)
        .where(eq(AgentConfig.agentId, agentId));

    //@ts-ignore
    const session = await getOrCreateAgentSession(agentConfig[0], user?.primaryEmailAddress?.emailAddress);
    const slug = String(toolSlug).toLowerCase().replace(/[\s_-]+/g, "");
    const connectionRequest = await session.authorize(slug);

    return NextResponse.json({
        redirectUrl: connectionRequest.redirectUrl
    });
}

export async function DELETE(req: NextRequest) {
    const user = await currentUser();
if (!user) {
    return NextResponse.json({ error: "Unauthorized User" }, { status: 401 });
}
    try{
    
    const { toolSlug, agentId } = await req.json();
    const slug = String(toolSlug).toLowerCase().replace(/[\s_-]+/g, "");

    const result = await db.select().from(AgentConfig)
        .where(eq(AgentConfig.agentId, agentId));

    const compositonSessionId = result[0].composioSessionID;

    const session = await composio.use(compositonSessionId ?? '')

    const toolKits = await session.toolkits();

    const toolKit=toolKits.items.find(
        (item:any)=>item.slug.toLowerCase().replace(/[\s_-]+/g, "") === slug
    );

    const sessionConnectedAccountId=toolKit?.connection?.connectedAccount?.id??null;

    if(!sessionConnectedAccountId)
    {
        return NextResponse.json({error:'Connection Not Found'},{status:404})
    }

    const accounts = await composio.connectedAccounts.list({
    userIds: [user.primaryEmailAddress?.emailAddress ?? ""],
    toolkitSlugs: [slug],
});

for (const account of accounts.items) {
    await composio.connectedAccounts.delete(account.id);
}

    return NextResponse.json({success: true});
} catch (error) {
        console.error("Disconnect error:", error);
        return NextResponse.json({ error: "Failed to disconnect" }, { status: 500 });
    }
}