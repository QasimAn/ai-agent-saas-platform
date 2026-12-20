"use client";
import axios from "axios";
import { useEffect, useState } from "react";
import { CreatedAgentType } from "./CreateAgent";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Ellipsis, Pause, Pencil, Trash, Play, CalendarClockIcon, MessageCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Button } from "@base-ui/react";
import AgentEditSheet from "./AgentEditSheet";
import AgentChatDrawer from "./AgentChatDrawer";
// import { Play } from "next/font/google";

function MyAgents() {
  const [myAgents, setMyAgents] = useState<CreatedAgentType[] | null>();
  const [openEditAgentSheet, setOpendEditAgentSheet]=useState(false);
  const [selectedEditAgent, setSelectedEditAgent] = useState<CreatedAgentType | null>(null);
  const [openChatDrawer, setOpenChatDrawer] = useState(false);
  const [selectedChatAgent, setSelectedChatAgent] = useState<CreatedAgentType | null>(null);
  //fetch all user agents

  useEffect(() => {
    AllUserAgent();
  }, []);

  const AllUserAgent = async () => {
    const result = await axios.get("/api/agent/configure");
    console.log(result);
    setMyAgents(result.data);
  };
  return (
    <div className="mt-5">
      <h2 className="font-bold text-2xl">My Agents</h2>
      <p className="text-sm text-muted-foreground mt-1">
        Run, Manage and Update All the agents you've created.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
        {myAgents?.map((agent, index) => (
          <div  key={agent?.agentId || index} className="p-3 border rounded-2xl">
            <div className="flex justify-between items-center">
              <img
                src={agent?.agentImage}
                alt={agent.name}
                width={30}
                height={30}
                className="p-2 border size-16 rounded-xl bg-slate-100"
              />
              <div>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label="More agent options"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Ellipsis />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuGroup>
                      <DropdownMenuItem>
                        <Play /> Run Now{" "}
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Pause /> Pause Now{" "}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={()=>{setSelectedEditAgent(agent); setOpendEditAgentSheet(true);}}>
                           <Pencil />Edit Agent{" "}
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem variant="destructive">
                        <Trash /> Delete Agent{" "}
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            <div className="my-2" >
                <h2 className="font-bold flex gap-2" >{agent.name}
                    <span className="font-normal text-green-700 bg-green-100 px-2 py-0.5 rounded-2xl">{agent.status}</span></h2>
                    <p className="line-clamp-1 mt-1">{agent?.description}</p>
                    <div className="flex gap-1 items-center mt-4">
                        <CalendarClockIcon className="h-4 w-4 text-purple-700" />
                        <p className="text-xs text-muted-foreground">{agent?.schedule?.frequency} 
                            {agent?.schedule?.type == 'recurring' && 
                             <span>
                                &nbsp; at{agent?.schedule?.time}
                                </span>}</p>
                    </div>
                    <Separator className={'my-3'} />
                    <div className="flex items-center gap-2.5 w-full">
                    <Button className={'bg-purple-700 hover:bg-purple-800 w-full h-10 py-2.5 mt-2 rounded-xl text-white flex items-center justify-center gap-2 '}
                    ><Play className="h-4 w-4"/>
                    <span>Run Agent</span>
                    </Button>
                    <Button className={'bg-purple-700 hover:bg-purple-800 w-full h-10 py-2.5 mt-2 rounded-xl text-white flex items-center justify-center gap-2 '}
                    onClick={()=>{
                      setSelectedChatAgent(agent);
                      setOpenChatDrawer(true);
                    }}
                    ><MessageCircle /> Chat with Agent</Button>
                    </div>
            </div>
          </div>
        ))}
      </div>
            {openEditAgentSheet  && <AgentEditSheet 
              agentConfig={selectedEditAgent}
             setUpdatedAgent={()=> AllUserAgent()}
             openSheet={openEditAgentSheet} 
             closeSheet={(v:boolean)=>setOpendEditAgentSheet(v)}
             />}
             
             {selectedChatAgent && (
             <AgentChatDrawer
                 key={selectedChatAgent.agentId}
                 agent={selectedChatAgent}
                 open={openChatDrawer}
                 onOpenChange={setOpenChatDrawer}
                 />
             )}
    </div>
  );
}

export default MyAgents; 
