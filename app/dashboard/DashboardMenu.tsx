'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import Sidebar from './component/SideBar/sidebar';

export default function DashboardMenu() {
  const [open, setOpen] = useState(false);

  return (
    <aside className="md:fixed md:w-[270px]">
      <button
        className="flex w-full items-center gap-2 border-b bg-white px-5 py-3 text-sm font-semibold text-indigo-900 md:hidden"
        aria-expanded={open}
        aria-controls="dashboard-menu"
        onClick={() => setOpen(!open)}
      >
        Dashboard menu <ChevronRight size={16} className={open ? 'rotate-90' : ''} />
      </button>
      <div id="dashboard-menu" className={`${open ? 'block' : 'hidden'} max-h-[60vh] overflow-y-auto md:block md:max-h-[calc(100vh-56px)]`}>
        <Sidebar />
      </div>
    </aside>
  );
}
