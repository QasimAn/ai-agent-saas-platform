import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";
import { AgentConfigSystemPrompt } from "@/data/Prompt";
import { db } from "@/db";
import { AgentConfig, AgentRun, tools } from "@/db";
import { currentUser } from "@clerk/nextjs/server";
import { desc, eq as drizzleEq, eq, SQL, and } from "drizzle-orm";
import { clearComposioSessionID } from "@/lib/get-agent-composio-session";
import { calculateNextDailyRun } from "@/lib/agent-schedule";

export const runtime = "nodejs";
export const maxDuration = 300;

const groq = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: ("https://api.groq.com/openai/v1"),
});

export async function POST(req: NextRequest) {
    try {
        const { prompt, timezone } = await req.json();
        const user = await currentUser();
        const userEmail = user?.primaryEmailAddress?.emailAddress;
        if (!userEmail) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const aiTools = await db
            .select({
                slug: tools.slug,
            })
            .from(tools);

        const completion = await groq.chat.completions.create({
            model: "openai/gpt-oss-120b",
            messages: [
                {
                    role: "system",
                    content:
                        AgentConfigSystemPrompt.replace("{USER_PROMPT}", prompt).replace(
                            "{AVAILABLE_TOOLS}",
                            JSON.stringify(aiTools)
                        ) +
                        `\n\nIMPORTANT: Return ONLY valid JSON. Do NOT nest fields inside "config" or "agent".
When more information is needed, return:
{
  "status": "needs_clarification",
  "clarificationQuestions": [
    {
      "id": "q1",
      "question": "string",
      "type": "single_select" | "text",
      "options": ["string"],
      "allowCustom": true,
      "customPlaceholder": "string"
    }
  ]
}

When ready to create the agent, return:
{
  "status": "ready",
  "name": "Short descriptive agent name",
  "description": "1-2 sentence summary of what this agent does",
  "instructions": "Step-by-step system instructions for the agent",
  "objective": "Clear primary goal of the agent",
  "tools": ["relevant-tool-slug"],
  "skills": "Comma-separated skills",
  "schedule": {
    "type": "recurring" | "once" | "manual",
    "frequency": "daily" | "weekly" | "hourly" | "on-demand",
    "time": "HH:mm in 24-hour format, e.g. 21:00, or null if none was given"
      },
  "outputFormat": "markdown"
}`,
                },
                { role: "user", content: prompt },
            ],
            response_format: { type: "json_object" },
        });

        // To save final Agent config
        const rawText = completion.choices?.[0]?.message?.content || "{}";
        const aiOutput = JSON.parse(rawText);

        if (aiOutput.status === "ready") {
            const config = aiOutput.config || aiOutput.agent || aiOutput;
            const agentId = crypto.randomUUID();

            const dbResult = await db
                .insert(AgentConfig)
                .values({
                    name: config.name,
                    description: config.description,
                    instructions: config.instructions,
                    objective: config.objective,
                    tools: config.tools || [],
                    skills: Array.isArray(config.skills)
                        ? config.skills.join(", ")
                        : config.skills,
                    outputFormat: config.outputFormat,
                    agentImage:
                        'https://api.dicebear.com/10.x/gaze/svg?tags=animation&seed=Felix'+agentId,
                    agentId: agentId,
                    userEmail: user?.primaryEmailAddress?.emailAddress,
                    schedule: {
                        time: config.schedule?.time,
                        type: config.schedule?.type,
                        frequency: config.schedule?.frequency,
                        timezone: timezone,
                    },
                })
                .returning();

                //Generate Next Run and add to Agent Run table
                console.log("AI OUTPUT:", JSON.stringify(aiOutput, null, 2));
                console.log("DB RESULT:", JSON.stringify(dbResult[0], null, 2));
                const schedule = config.schedule;
                console.log("SCHEDULE RAW:", JSON.stringify(schedule));

                const type = String(schedule?.type || "").toLowerCase();
const frequency = String(schedule?.frequency || "").toLowerCase();

const isDaily =
  type === "daily" ||
  (type === "recurring" && frequency === "daily");

const scheduleTime =
  typeof schedule?.time === "string" ? schedule.time : null;

let firstRun: Date | null = null;
try {
  if (isDaily && scheduleTime) {
    firstRun = calculateNextDailyRun({
      time: scheduleTime,
      timezone: timezone,
    });
  }
} catch (err) {
  console.error("Could not calculate first run:", err);
}

                console.log("firstRun", firstRun);

if (firstRun) {
    const runInsert = await db.insert(AgentRun)
        .values({
            agentId,
            userEmail,
            scheduledFor: firstRun,
            timezone: timezone,
            status: 'scheduled',
        }).returning();
    console.log(runInsert);
}

            return NextResponse.json({ ...dbResult[0], status: "ready" });
        }

        return NextResponse.json(aiOutput);
    } catch (error: any) {
        console.error("Groq API Error:", error);
        return NextResponse.json(
            { error: error.message || "Failed to generate config" },
            { status: 500 }
        );
    }
}

export async function PUT(req: NextRequest) {
    try {
        const user = await currentUser();
        const email = user?.primaryEmailAddress?.emailAddress;
        if (!email) {
            return NextResponse.json({ error: "Unauthorized user" }, { status: 401 });
        }

        const body = await req.json();

         const tools = (Array.isArray(body.tools) ? body.tools : [])
             .map((t: any) => (typeof t === "string" ? t : t?.slug))
             .filter(Boolean);

        const result = await db
            .update(AgentConfig)
            .set({
                name: body.name,
                agentImage: body.agentImage,
                description: body.description,
                instructions: body.instructions,
                objective: body.objective,
                tools,
                skills: body.skills,
                schedule: body.schedule,
                outputFormat: body.outputFormat,
                status: body.status,
            })
            .where(and(
                drizzleEq(AgentConfig.agentId, body.agentId),
                drizzleEq(AgentConfig.userEmail, email)
            ))
            .returning();

            if (result[0]) {
    await clearComposioSessionID(body.agentId);
}

        return NextResponse.json(result[0]);
    } catch (e) {
        console.error("PUT /configure failed:", e);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}


export async function GET(req:NextRequest) {
    const user= await currentUser();

    if(!user)
        {
          return NextResponse.json({error:'Unauthorized user '}, {status:400})
        }



    const result= await db.select().from(AgentConfig)
    .where(eq(AgentConfig.userEmail,user?.primaryEmailAddress?.emailAddress??''))
    .orderBy(desc(AgentConfig?.createdAt))

    return NextResponse.json(result);
    
}
