'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Anchor, ArrowUpRight, Bell, ChevronRight, CircleHelp, ContactRound, ExternalLink, Images, LayoutDashboard, LogOut, Menu, Package, Search, Settings2, ShieldCheck, ShoppingBag, Store, Users, UserRoundCog, X } from 'lucide-react';
import { useWorkspace } from '../workspace';
import { directory, hasFullAccess, isRestricted, recordName, sections } from '../model';
import { Avatar, Dialog } from '../ui';

const links = [
  { group: 'Workspace', label: 'Overview', url: '/admin', icon: LayoutDashboard },
  { group: 'Workspace', ...directory.leads, label: 'Leads', icon: ContactRound },
  { group: 'Workspace', ...directory.orders, label: 'Orders', icon: ShoppingBag },
  { group: 'Marketplace', ...directory.buyers, label: 'Buyers', icon: Users },
  { group: 'Marketplace', ...directory.sellers, label: 'Sellers', icon: Store },
  { group: 'Marketplace', ...directory.products, label: 'Products', icon: Package },
  { group: 'Marketplace', label: 'Maritime categories', url: '/admin/maritime-categories', icon: Images },
  { group: 'Administration', ...directory.admins, label: 'Admins', icon: ShieldCheck },
  { group: 'Administration', ...directory.subadmins, label: 'Sub-admins', icon: UserRoundCog },
  { group: 'Administration', label: 'Settings', url: '/admin/setting', icon: Settings2 },
];

export default function AdminShell({ children }: {children:ReactNode}) {
  const { data, logout } = useWorkspace();
  const { user, records, settings } = data;
  const pathname = usePathname();
  const path = pathname === '/admin/admindashboard' ? '/admin' : pathname;
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState<'search'|'notifications'|'help'>();
  const [query, setQuery] = useState('');
  const fullAccess = hasFullAccess(user.role);
  const items = links.filter(item => fullAccess || !isRestricted(item.url));
  const current = items.find(item => item.url === path);
  const newLeads = records.leads.filter(lead => lead.status === 'New').length;
  const notices = [
    { label:'New leads', count:newLeads, enabled:settings.notifyLeads, url:'/admin/lead?status=New' },
    { label:'Pending sellers', count:records.sellers.filter(r => r.status === 'Pending').length, enabled:settings.notifySellers, url:'/admin/manageseller?status=Pending' },
    { label:'Pending products', count:records.products.filter(r => r.status === 'Pending').length, enabled:settings.notifyProducts, url:'/admin/product?status=Pending' },
    { label:'Flagged buyers', count:records.buyers.filter(r => r.status === 'Flagged').length, enabled:settings.notifyBuyers, url:'/admin/managebuyer?status=Flagged' },
  ].filter(item => item.enabled && item.count);
  const search = () => { setQuery(''); setModal('search'); };
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key === 'Escape') setDrawer(false);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        search();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  const results = modal !== 'search' ? [] : [
    ...items.map(item => ({ name:item.label, group:item.group, url:item.url })),
    ...sections.flatMap(section => records[section].map(row => ({
      name:recordName(row), group:directory[section].title, url:directory[section].url + '?record=' + row.id,
    }))),
    ...fullAccess ? data.categories.map(cat => ({
      name:cat.name, group:'Maritime categories', url:'/admin/maritime-categories?category=' + cat.id,
    })) : [],
  ].filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0,14);

  return <div className={settings.compact ? 'mm-compact' : ''}>
    {drawer && <button className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" aria-label="Close navigation" onClick={() => setDrawer(false)} />}
    <aside className={'fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col bg-[#102840] text-white transition-transform lg:visible lg:translate-x-0 ' + (drawer ? 'translate-x-0' : 'invisible -translate-x-full')}>
      <div className="flex h-[74px] shrink-0 items-center justify-between border-b border-white/10 px-5">
        <Link href="/admin" onClick={() => setDrawer(false)} className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
          <span className="grid size-9 place-items-center rounded-xl bg-teal-400 text-[#102840]"><Anchor size={23} strokeWidth={2.4} /></span>MarineMart
        </Link>
        <button className="lg:hidden" aria-label="Close sidebar" onClick={() => setDrawer(false)}><X size={20}/></button>
      </div>
      <nav aria-label="Admin navigation" className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        {items.map(({ group,label,url,icon:Icon },i) => <div key={url}>
          {items[i-1]?.group !== group && <p className="mb-2 mt-7 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">{group}</p>}
          <Link href={url} onClick={() => setDrawer(false)} aria-current={path===url?'page':undefined}
            className={'mb-1 flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ' + (path===url?'bg-[#1b4757] text-teal-200':'text-slate-200 hover:bg-white/10')}>
            <Icon size={18} />{label}
            {url===directory.leads.url && newLeads>0 && <span className="ml-auto rounded-md bg-teal-300 px-1.5 text-xs font-bold leading-5 text-teal-950">{newLeads}</span>}
          </Link>
        </div>)}
      </nav>
      <div className="flex items-center gap-3 border-t border-white/10 p-4">
        <Avatar name={user.name} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{user.name}</p><p className="text-xs text-slate-300">{user.local?'Local development':user.role==='superadmin'?'Owner':user.role==='admin'?'Administrator':'Sub-admin'}</p></div>
        <button className="p-2 text-slate-300 hover:text-white" title={user.local?'Exit admin':'Sign out'} aria-label={user.local?'Exit admin':'Sign out'} onClick={logout}><LogOut size={17} /></button>
      </div>
    </aside>
    <div className="lg:pl-[248px]">
      <header className="sticky top-0 z-30 flex h-[74px] items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-7">
        <button className="mm-icon lg:!hidden" aria-label="Open admin menu" onClick={() => setDrawer(true)}><Menu size={22} /></button>
        <div className="flex min-w-0 items-center gap-2 text-sm font-medium"><span className="hidden text-slate-500 sm:block">Admin</span><ChevronRight className="hidden text-slate-400 sm:block" size={15} /><span className="truncate">{current?.label || 'Admin'}</span></div>
        <button aria-label="Search admin" onClick={search} className="ml-auto flex items-center gap-2 rounded-lg p-2.5 text-sm text-slate-500 hover:bg-slate-100 md:w-60 md:border md:border-slate-200 md:bg-slate-50">
          <Search size={17}/><span className="hidden md:block">Search admin</span><kbd className="ml-auto hidden rounded border bg-white px-1.5 text-[11px] md:inline">Ctrl K</kbd>
        </button>
        <button aria-label="Notifications" className="mm-icon relative" onClick={() => setModal('notifications')}><Bell size={19}/>{notices.length>0 && <span className="absolute right-2 top-1.5 size-2 rounded-full bg-teal-600 ring-2 ring-white"/>}</button>
        <button aria-label="Admin help" className="mm-icon max-sm:!hidden" onClick={() => setModal('help')}><CircleHelp size={19}/></button>
        <Link href="/" target="_blank" aria-label="View site" className="flex shrink-0 items-center gap-2 border-l pl-3 text-sm font-semibold text-teal-700 md:pl-5"><span className="hidden sm:inline">View site</span><ExternalLink size={16}/></Link>
      </header>
      {current ? children : <div className="mm-page"><h1 className="mm-title">Administrator access required</h1><Link href="/admin" className="mt-6 inline-block text-teal-700">Back to overview</Link></div>}
    </div>
    {modal && <Dialog title={modal==='search'?'Search admin':modal==='help'?'Admin help':'Notifications'} close={() => setModal(undefined)}>
      <div className="p-5">
        {modal==='search' && <>
          <input autoFocus type="search" className="mm-input mb-3" aria-label="Find a page or record" placeholder="Find a page, category or record" value={query} onChange={event => setQuery(event.target.value)} />
          {results.length===0 && <p>No results found.</p>}
          {results.map(item => <Link className="flex items-center gap-2 rounded-lg p-3 text-sm hover:bg-slate-50" key={item.url} onClick={() => setModal(undefined)} href={item.url}>
            <span className="truncate font-semibold">{item.name}</span><span className="ml-auto shrink-0 text-xs text-slate-500">{item.group}</span><ArrowUpRight size={15}/>
          </Link>)}
        </>}
        {modal==='notifications' && (notices.length ? notices.map(item => <Link key={item.url} href={item.url} className="flex items-center justify-between rounded-lg p-3 text-sm font-semibold hover:bg-slate-50" onClick={() => setModal(undefined)}>{item.label}<span>{item.count}</span></Link>) : <p className="text-sm">No items need review.</p>)}
        {modal==='help' && <div className="space-y-3 text-sm leading-6 text-slate-600">
          <p>Use Ctrl K or ⌘ K to find a record or switch pages. Select a name to see its details.</p>
          <p>Save changes before leaving a form. If another person has changed a record, reload to see the latest version.</p>
          {data.sample && <p>Local development includes sample data. Changes stay on this server.</p>}
        </div>}
      </div>
    </Dialog>}
  </div>;
}
