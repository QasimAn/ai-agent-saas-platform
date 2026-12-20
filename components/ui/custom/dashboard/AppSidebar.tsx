"use client"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { UserDetailContext } from "@/context/UserDetailContext"
import { UserButton } from "@clerk/nextjs"
import { AppWindow, Blocks, Bot, BotIcon, Layers, Play, Settings, User2 } from "lucide-react"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { useContext, useState } from "react"

export function AppSidebar() {

    const path=usePathname();
    const {userDetail, setUserDetail} = useContext(UserDetailContext);
    const router = useRouter();

  return (
    <Sidebar>
      <SidebarHeader className="flex flex-row gap-2.5 items-center px-4 py-4">
        <Image src={"/logo.svg"} alt="logo" width={40} height={40}/>
        <h2 className="font-semibold text-lg text-slate-900">Magnet Ai</h2>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarMenuButton onClick={()=>router.push(`/dashboard`)} className={`h-12 gap-3 hover:bg-slate-100 ${path == "/dashboard" ? "bg-slate-100" : ""}`}>
            <div className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100">
              <AppWindow className="h-[18px] w-[18px] text-blue-900" />
            </div>
            <span>Dashboard</span>
          </SidebarMenuButton>
          <SidebarMenuButton onClick={()=>router.push(`/dashboard/agents`)} className={`h-12 gap-3 hover:bg-slate-100 ${path == ("/dashboard/agents") ? "bg-slate-100" : ""}`}>
            <div className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg bg-green-100">
              <Bot className="h-[18px] w-[18px] text-green-900" />
            </div>
            <span>Agents</span>
          </SidebarMenuButton>
          <SidebarMenuButton onClick={()=>router.push(`/dashboard/run`)} className={`h-12 gap-3 hover:bg-slate-100 ${path == ("/dashboard/play") ? "bg-slate-100" : ""}`}>
            <div className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100">
              <Play className="`h-[18px] `w-[18px] text-red-900" />
            </div>
            <span>Runs</span>
          </SidebarMenuButton>
          <SidebarMenuButton onClick={()=>router.push(`/dashboard/integrations`)} className={`h-12 gap-3 hover:bg-slate-100 ${path == ("/dashboard/integrations") ? "bg-slate-100" : ""}`}>
            <div className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-100">
              <Blocks className="`h-[18px] `w-[18px] text-purple-900" />
            </div>
            <span>Integration</span>
          </SidebarMenuButton>
          <SidebarMenuButton onClick={()=>router.push(`/dashboard/templates`)} className={`h-12 gap-3 hover:bg-slate-100 ${path == ("/dashboard/templates") ? "bg-slate-100" : ""}`}>
            <div className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-100">
              <Layers className="`h-[18px] `w-[18px] text-orange-900" />
            </div>
            <span>Templates</span>
          </SidebarMenuButton>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>User</SidebarGroupLabel>
          <SidebarMenuButton className={`h-12 gap-3 hover:bg-slate-100 ${path == ("/dashboard/settings") ? "bg-slate-100" : ""}`}>
            <div className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100">
              <Settings className="`h-[18px] `w-[18px] text-gray-900" />
            </div>
            <span>Settings</span>
          </SidebarMenuButton>
          <SidebarMenuButton className={`h-12 gap-3 hover:bg-slate-100 ${path == ("/dashboard/profile") ? "bg-slate-100" : ""}`}>
            <div className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg bg-yellow-100">
              <User2 className="`h-[18px] `w-[18px] text-yellow-900" />
            </div>
            <span>Profile</span>
          </SidebarMenuButton>
        </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
            <div className="p-2 border rounded-lg flex gap-2 flex-col">
                <h2 className="flex justify-between">Agents <span>{userDetail?.agentCredits} /5</span></h2>
                <h2 className="flex justify-between">Credits <span>{userDetail?.usageCredits}</span></h2>
                <progress value={66} />
            </div>
            <div className="flex items-center p-2 mt-2 gap-2.5">
                <UserButton />
                <span>{userDetail?.name}</span>
            </div>
      </SidebarFooter>
    </Sidebar>
  )
}