import { AppSidebar } from '@/components/ui/custom/dashboard/AppSidebar'
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { Sidebar } from 'lucide-react'
import React from 'react'

function Dashboardlayout({children}: any) {
  return (
        <SidebarProvider>
            <AppSidebar/>
            <div className='w-full' >
            <SidebarTrigger/>
           {children}
           </div>
        </SidebarProvider>
  )
}

export default Dashboardlayout