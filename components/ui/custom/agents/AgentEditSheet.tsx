 import React, { useMemo, useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet"
import type { CreatedAgentType } from "./CreateAgent"
import { Link2, Loader2Icon, Plus, Shuffle, Unlink, X, Loader2 } from "lucide-react"
import { toast } from "../../toast"
import axios from "axios"

type Props = {
    children?: React.ReactNode,
    agentConfig: CreatedAgentType | null,
    setUpdatedAgent: any,
    openSheet?: boolean,
    closeSheet?: any
}

type Tool = { name: string; connected: boolean; slug: string; logo: string }

type Schedule = {
    type?: "once" | "recurring" | "manual"
    time?: string // "HH:mm" (what <input type="time"> uses)
    frequency?: string
}

type DraftAgent = {
    agentId?: string
    name?: string | null
    agentImage?: string | null
    description?: string | null
    objective?: string | null
    instructions?: string | null
    schedule?: Schedule
    skills?: string[]
    tools?: Tool[]
    outputFormat?: string | null
}

// Options match what the system prompt in api/agent/configure/route.ts tells the AI to return.
const RUN_TYPES = ["once", "recurring", "manual"]
const FREQUENCIES = ["daily", "weekly", "hourly", "on-demand"]

// The two tools shown in the "Connected Tools" section (edit this list to add more).

const TOOL_LOGOS: Record<string, string> = {
    gmail: "https://logos.composio.dev/api/gmail",
    google_calendar: "https://logos.composio.dev/api/googlecalendar",
}
const TOOL_OPTIONS = Object.keys(TOOL_LOGOS)  //["GoogleCalander", "Gmail"]
// "google-calendar" / "Google Calendar" -> "google_calendar", so slugs from the AI still match
const normalizeToolName = (name: string) =>
    name.trim().toLowerCase().replace(/[\s-]+/g, "_")

const selectClass =
    "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"

// ---------- normalisers for the jsonb columns ----------

const parseJson = (value: unknown): unknown => {
    if (typeof value !== "string") return value
    try {
        return JSON.parse(value)
    } catch {
        return value
    }
}

// array | JSON string | double-encoded JSON string | "a, b, c"
const parseSkills = (value: unknown): string[] => {
    const parsed = parseJson(parseJson(value))
    if (Array.isArray(parsed)) {
        return parsed.map((s: any) =>
            typeof s === "string" ? s : String(s?.name ?? s)
        )
    }
    if (typeof parsed === "string") {
        return parsed
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
    }
    return []
}

// ["google_calendar", "notion"] | [{ name, connected }] | JSON strings of either
const parseTools = (value: unknown): Tool[] => {
    const parsed = parseJson(parseJson(value))
    if (!Array.isArray(parsed)) return []
    return parsed.map((item: any) =>
        typeof item === "string"
            ? { name: item, slug: item, logo: "", connected: false }
            : {
                  name: String(item?.name ?? item?.slug ?? item?.id ?? "tool"),
                  slug: String(item?.slug ?? item?.name ?? item?.id ?? "tool"),
                  logo: String(item?.logo ?? ""),
                  connected: Boolean(item?.connected),
              }
    )
}

const parseSchedule = (value: unknown): Schedule | undefined => {
    const parsed = parseJson(parseJson(value))
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Schedule)
        : undefined
}

const normalizeAgent = (agent: DraftAgent | null | undefined): DraftAgent | null =>
    agent
        ? {
              ...agent,
              skills: parseSkills(agent.skills),
              tools: parseTools(agent.tools),
              schedule: parseSchedule(agent.schedule),
          }
        : null

// ---------- component ----------

function AgentEditSheet({
    children,
    agentConfig,
    setUpdatedAgent,
    openSheet = false,
    closeSheet,
}: Props) {
    const initialAgent = useMemo(
        () => normalizeAgent(agentConfig as unknown as DraftAgent | null),
        [agentConfig]
    )

    const [open, setOpen] = useState(openSheet)
    const [draftAgent, setDraftAgent] = useState<DraftAgent | null>(initialAgent)
    const [newSkill, setNewSkill] = useState("")
    const [loadingTools, setLoadingTools] = useState(false);
    const [disconnectingSlug,setDisConnectingSlug]=useState<string | null>(null);

    useEffect(() => {
    if (!open || !initialAgent?.agentId) return

    const fetchAgentTools = async () => {
        try {
            const res = await axios.get(
                `/api/agent/tools?agentId=${initialAgent.agentId}`
            )

            console.log(res.data)

            const fetchedTools: Tool[] = (res.data || []).map((item: any) => ({
                slug: item.slug,
                name: item.name || item.slug,
                logo: item.logo || "",
                connected: Boolean(item.connect),
            }))

            if (fetchedTools.length > 0) {
                updateDraft("tools", fetchedTools)
            }
        } catch (error) {
            console.error("Failed to fetch agent tools:", error)
        }
    }
fetchAgentTools()

    // Refresh the tool list when the user comes back from the Google sign-in tab
    const onFocus = () => {
      fetchAgentTools()
    }
    window.addEventListener("focus", onFocus)

    return () => {
      window.removeEventListener("focus", onFocus)
    }
  }, [open, initialAgent])

    const updateDraft = (key: string, value: unknown) => {
        setDraftAgent(
            (prev) => ({ ...prev, [key]: value }) as DraftAgent
        )
    }

    const updateSchedule = (patch: Partial<Schedule>) => {
        setDraftAgent(
            (prev) =>
                ({
                    ...prev,
                    schedule: { ...prev?.schedule, ...patch },
                }) as DraftAgent
        )
    }

    // "once" / "manual" have no frequency; "recurring" defaults to daily
    const handleRunTypeChange = (value: string) => {
        const type = value as "once" | "recurring" | "manual"
        updateSchedule({
            type,
            frequency:
                type === "recurring"
                    ? draftAgent?.schedule?.frequency ?? "daily"
                    : undefined,
        })
    }

    // Always exactly the two TOOL_OPTIONS; the connected flag comes from the agent's saved tools.
    const tools = useMemo<Tool[]>(
        () =>
            TOOL_OPTIONS.map((name) => {
                const saved = (draftAgent?.tools ?? []).find(
                    (tool) => normalizeToolName(tool.name) === name
                )
                return {
                    name,
                    slug: saved?.slug ?? name,
                    logo: saved?.logo || TOOL_LOGOS[name] || "",
                    connected: Boolean(saved?.connected),
                }
            }),
        [draftAgent?.tools]
    )

    const shuffleImage = () => {
        const newImage =
            `https://api.dicebear.com/10.x/gaze/svg?seed=${crypto.randomUUID()}`
        updateDraft("agentImage", newImage)
    }

    const addSkill = () => {
        const skill = newSkill.trim()
        if (!skill) return

        const current = draftAgent?.skills ?? []
        const exists = current.some(
            (s) => s.toLowerCase() === skill.toLowerCase()
        )
        if (!exists) {
            updateDraft("skills", [...current, skill])
        }
        setNewSkill("")
    }

    const removeSkill = (skillToRemove: string) => {
        updateDraft(
            "skills",
            (draftAgent?.skills ?? []).filter((s) => s !== skillToRemove)
        )
    }

    //Get Tools

    const GetTools=async()=>{
        setLoadingTools(true);
        const result = await axios.get('/api/agent/tools?agentId='+agentConfig?.agentId);
        console.log(result.data);
        updateDraft("tools", parseTools(result.data));
        setLoadingTools(false);
    }

    // local toggle only; real OAuth comes later in the course
    const toggleTool = (toolName: string) => {
        // tools the agent already had that are not one of the two options are kept untouched
        const others = (draftAgent?.tools ?? []).filter(
            (tool) => !TOOL_OPTIONS.includes(normalizeToolName(tool.name))
        )
        updateDraft("tools", [
            ...tools.map((tool) =>
                tool.name === toolName
                    ? { ...tool, connected: !tool.connected }
                    : tool
            ),
            ...others,
        ])
    }

    const connectedToolCount = useMemo(() => {
        return tools.filter((tool) => tool.connected).length
    }, [tools])

    const hasSchedule =
        draftAgent?.schedule?.type === "once" ||
        draftAgent?.schedule?.type === "recurring"

    const handleCancel = () => {
        setDraftAgent(initialAgent)
        setNewSkill("")
        setOpen(false)
    }

    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault()
        //Update to DB as well
        const result = await axios.put('/api/agent/configure', {
    ...draftAgent,
    tools: (draftAgent?.tools ?? []).map((t: any) =>
        typeof t === "string" ? t : t.slug
    ),
});
        console.log(result.data);
        if(result.data?.error){
            toast.add({
            type: 'error',
            title: result.data.error,
        })
        return;
        }
        

        setUpdatedAgent(draftAgent),

        toast.add({
            type: 'success',
            title: "Agent Updated",
  
    })


        setOpen(false)
        // closeSheet(false)
    }


    if (!draftAgent) {
        return null
     }


    const connectTool = async (slug: string) => {
  const result = await axios.post('/api/agent/tools/connect', {
    agentId: agentConfig?.agentId ?? '',
    toolSlug: slug,
  });
  console.log(result.data);

  window.open(result?.data?.redirectUrl);
}

const disconnectTool = async (slug: string) => {
    setDisConnectingSlug(slug);
  try {
    const result = await axios.delete('/api/agent/tools/connect', {
      data: {
         toolSlug: slug,
         agentId: agentConfig?.agentId
         },
    })

    if (result.data?.error) {
      toast.add({
        type: 'error',
        title: result.data.error,
      })
      setDisConnectingSlug(null);
      return
    }

    toast.add({
      type: 'success',
      title: 'Tool disconnected',
    })
    setDisConnectingSlug(null);
    setOpen(false)
    closeSheet?.(false)
  } catch (error) {
    console.error('Failed to disconnect tool:', error)
    toast.add({
      type: 'error',
      title: 'Failed to disconnect tool',
    })
  }
}


    return (
        <Sheet open={open} onOpenChange={(v:boolean) => { setOpen(v); closeSheet?.(v) }}> 
            {/* If your sheet.tsx is the Radix flavour and this errors, use: <SheetTrigger asChild>{children}</SheetTrigger> */}
            {React.isValidElement(children) && (
                <SheetTrigger render={children} />
            )}

            <SheetContent className="flex w-full flex-col p-0 sm:max-w-sm">
                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <SheetHeader className="border-b px-5 py-4">
                        <div className="flex items-center gap-2.5">
                            <img
                                src={draftAgent.agentImage ?? "/logo.svg"}
                                alt={draftAgent.name ?? "Agent"}
                                className="size-10 rounded-xl border bg-slate-100 p-1"
                            />
                            <div>
                                <SheetTitle>
                                    Edit Agent
                                </SheetTitle>
                                <SheetDescription>
                                    Update how this agent looks,
                                    works and runs.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    {/* Scrollable Content */}
                    <ScrollArea className="min-h-0 flex-1">
                        <div className="space-y-6 p-5">
                            {/* Agent Image */}
                            <section className="flex items-center gap-4 rounded-2xl border bg-muted/30 p-4">
                                <img
                                    src={
                                        draftAgent.agentImage ??
                                        "/logo.svg"
                                    }
                                    alt={
                                        draftAgent.name ??
                                        "Agent"
                                    }
                                    width={88}
                                    height={88}
                                    className="size-20 rounded-2xl border bg-slate-100 p-2"
                                />
                                <div className="space-y-2">
                                    <div>
                                        <p className="font-medium">
                                            Agent Image
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Shuffle to generate a new
                                            look.
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={shuffleImage}
                                    >
                                        <Shuffle className="size-4" />
                                        Shuffle Image
                                    </Button>
                                </div>
                            </section>

                            {/* Name */}
                            <section className="space-y-2">
                                <Label htmlFor="agent-name">
                                    Agent Name
                                </Label>
                                <Input
                                    id="agent-name"
                                    value={
                                        draftAgent.name ?? ""
                                    }
                                    onChange={(event) =>
                                        updateDraft(
                                            "name",
                                            event.target.value
                                        )
                                    }
                                    placeholder="Give your agent a name"
                                    required
                                />
                            </section>

                            {/* Objective + Instructions */}
                            <section className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="agent-prompt">
                                        Objective
                                    </Label>
                                    <Textarea
                                        id="agent-prompt"
                                        value={
                                            draftAgent.objective ??
                                            ""
                                        }
                                        onChange={(event) =>
                                            updateDraft(
                                                "objective",
                                                event.target.value
                                            )
                                        }
                                        placeholder="What should this agent accomplish?"
                                        className="min-h-24 resize-y"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="agent-instructions">
                                        Instructions
                                    </Label>
                                    <Textarea
                                        id="agent-instructions"
                                        value={
                                            draftAgent.instructions ??
                                            ""
                                        }
                                        onChange={(event) =>
                                            updateDraft(
                                                "instructions",
                                                event.target.value
                                            )
                                        }
                                        placeholder="Add detailed instructions for how this agent should work"
                                        className="min-h-32 resize-y"
                                    />
                                </div>
                            </section>

                            {/* Schedule */}
                            <section className="space-y-4 rounded-2xl border bg-muted/30 p-4">
                                <div>
                                    <h3 className="font-medium">
                                        Schedule
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        Choose when and how often
                                        this agent runs.
                                    </p>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    {/* Run Type */}
                                    <div className="space-y-2">
                                        <Label htmlFor="agent-run-type">
                                            Run type
                                        </Label>
                                        <select
                                            id="agent-run-type"
                                            value={
                                                draftAgent.schedule?.type ??
                                                ""
                                            }
                                            onChange={(event) =>
                                                handleRunTypeChange(
                                                    event.target.value
                                                )
                                            }
                                            className={selectClass}
                                        >
                                            <option value="" disabled>
                                                Select run type
                                            </option>
                                            {RUN_TYPES.map((type) => (
                                                <option
                                                    key={type}
                                                    value={type}
                                                >
                                                    {type}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Time */}
                                    <div className="space-y-2">
                                        <Label htmlFor="agent-time">
                                            Time
                                        </Label>
                                        <Input
                                            id="agent-time"
                                            type="time"
                                            value={
                                                draftAgent.schedule?.time ??
                                                ""
                                            }
                                            onChange={(event) =>
                                                updateSchedule({
                                                    time: event.target.value,
                                                })
                                            }
                                            disabled={!hasSchedule}
                                        />
                                    </div>

                                    {/* Frequency (recurring runs only) */}
                                    <div className="space-y-2 sm:col-span-2">
                                        <Label htmlFor="agent-frequency">
                                            Frequency
                                        </Label>
                                        <select
                                            id="agent-frequency"
                                            value={
                                                draftAgent.schedule
                                                    ?.frequency ?? ""
                                            }
                                            onChange={(event) =>
                                                updateSchedule({
                                                    frequency:
                                                        event.target.value,
                                                })
                                            }
                                            disabled={
                                                draftAgent.schedule?.type !==
                                                "recurring"
                                            }
                                            className={selectClass}
                                        >
                                            <option value="" disabled>
                                                Select frequency
                                            </option>
                                            {FREQUENCIES.map((frequency) => (
                                                <option
                                                    key={frequency}
                                                    value={frequency}
                                                >
                                                    {frequency}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            {!hasSchedule && (
                                    <p className="text-xs text-muted-foreground">
                                        Set Run type to "once" or
                                        "recurring" to enable Time. Frequency
                                        is only available for "recurring".
                                    </p>
                                )}
                            </section>

                            {/* Skills */}
                            <section className="space-y-3">
                                <div>
                                    <h3 className="font-medium">
                                        Skills
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        Add or remove capabilities this
                                        agent should use.
                                    </p>
                                </div>

                                <div className="flex min-h-12 flex-wrap gap-2 rounded-xl border bg-muted/30 p-3">
                                    {(draftAgent.skills ?? []).length === 0 && (
                                        <p className="text-xs text-muted-foreground">
                                            No skills added yet.
                                        </p>
                                    )}
                                    {(draftAgent.skills ?? []).map((skill) => (
                                        <span
                                            key={skill}
                                            className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2.5 py-1 text-xs"
                                        >
                                            {skill}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeSkill(skill)
                                                }
                                                aria-label={`Remove ${skill}`}
                                                className="text-muted-foreground hover:text-foreground"
                                            >
                                                <X className="size-3" />
                                            </button>
                                        </span>
                                    ))}
                                </div>

                                <div className="flex items-center gap-2">
                                    <Input
                                        value={newSkill}
                                        onChange={(event) =>
                                            setNewSkill(event.target.value)
                                        }
                                        onKeyDown={(event) => {
                                            // Enter adds the skill instead of submitting the form
                                            if (event.key === "Enter") {
                                                event.preventDefault()
                                                addSkill()
                                            }
                                        }}
                                        placeholder="Add a skill"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={addSkill}
                                    >
                                        <Plus className="size-4" />
                                        Add
                                    </Button>
                                </div>
                            </section>

                            {/* Connected Tools */}
                            <section className="space-y-3">
                                <div>
                                    <h3 className="font-medium">
                                        Connected Tools
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        {connectedToolCount} of{" "}
                                        {tools.length} connected
                                    </p>
                                </div>
                            <div className="space-y-2">    
                                {loadingTools && 
                                <div className="p-2 border rounded-2xl flex items-center">
                                    <Loader2Icon className="animate-spin" /> Loading tools ...
                                </div>
                                }
                                {tools.map((tool) => (
    <div
        key={tool.slug || tool.name}
        className="flex items-center justify-between rounded-xl border bg-muted/30 p-3"
    >
        <div className="flex items-center gap-2.5">
            {/* ---> UPDATE THIS ICON BOX <--- */}
            <div className="flex size-8 items-center justify-center rounded-lg border bg-background overflow-hidden">
                {tool.logo ? (
                    <img
                        src={tool.logo}
                        alt={tool.name}
                        width={30}
                        height={30}
                        className="size-5 object-contain rounded-lg"
                     />
                 ) : tool.connected ? (
                     <Link2 className="size-4 text-green-600" />
                 ) : (
                     <Unlink className="size-4 text-muted-foreground" />
                 )}
                
            </div>
            

            <div>
                <p className="text-sm font-medium">{tool.name}</p>
                <p className="text-xs text-muted-foreground">
                    {tool.connected 
                    ? <span className="text-green-500">Connected</span> 
                    : <span className="text-red-500">Not connected</span>}
                </p>
            </div>
        </div>

        <Button
            type="button"
            onClick={() =>tool.connected?disconnectTool(tool.slug) : connectTool(tool.slug)}
            variant={ 
                tool.connected 
                ? "outline" 
                : "default"
            }
            size="sm"
            disabled={disconnectingSlug !== null}
            
       >
    {disconnectingSlug === tool.slug && <Loader2 className="animate-spin" />}
            {tool.connected ? "Disconnect" : "Connect"}
        </Button>
    </div>
))}
                            </div>
</section>
    </div>

                            
                     <div className="px-5 pb-4">
                            {/* Output Format */}
                            <section className="space-y-2">
                                <Label htmlFor="agent-output-format">
                                    Output Format
                                </Label>
                                <Textarea
                                    id="agent-output-format"
                                    value={
                                        draftAgent.outputFormat ??
                                        ""
                                    }
                                    onChange={(event) =>
                                        updateDraft(
                                            "outputFormat",
                                            event.target.value
                                        )
                                    }
                                    placeholder="Describe how the agent should format its results"
                                    className="min-h-24 resize-y"
                                />
                            </section>
                        </div>
                    </ScrollArea>

                    <SheetFooter className="border-t px-5 py-4">
                        <div className="flex justify-end gap-2.5">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleCancel}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                className="bg-purple-700 hover:bg-purple-800"
                            >
                                Save Changes
                            </Button>
                        </div>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    )
}

export default AgentEditSheet  
