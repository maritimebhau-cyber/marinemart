'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, ContactRound, Package, Plus, Store, Trash2, Users, Video } from 'lucide-react';
import { useWorkspace } from '../workspace';
import { useState } from 'react';
import { downloadCsv } from '../csv';
import { savedColumns } from '../recordColumns';
import { canAccessSection, canAccessUrl, directory, isSuperAdmin, sections, isTeam, recordName, type Section } from '../model';
import { Avatar, Badge, PageTitle } from '../ui';

const metrics = [
  { key: 'buyers', icon: Users, color: 'bg-sky-50 text-sky-700', detail: 'Active' },
  { key: 'sellers', icon: Store, color: 'bg-violet-50 text-violet-700', detail: 'Pending' },
  { key: 'products', icon: Package, color: 'bg-amber-50 text-amber-700', detail: 'Active' },
  { key: 'leads', icon: ContactRound, color: 'bg-teal-50 text-teal-700', detail: 'New' },
] as const;
const colors = ['#07847c','#4299df','#f3ab4e','#31516d','#e48183'];

function ProductActions() {
  return <>
    <Link href="/admin/product?new=1" className="mm-secondary"><Plus size={16}/> Add product</Link>
    <Link href="/admin/product?delete=1" className="mm-secondary !text-rose-700"><Trash2 size={16}/> Delete product</Link>
  </>;
}

export default function Overview() {
  const { data } = useWorkspace();
  const { records, categories, user } = data;
  const [section,setSection]=useState<Section>('buyers');
  const availableSections=sections.filter(key=>!isTeam(key)&&canAccessSection(user,key));
  const selectedSection=availableSections.includes(section)?section:availableSections[0]||'products';
  const leads = canAccessSection(user,'leads')?records.leads:[];
  const sales = records.orders.filter(order => order.status === 'Completed').reduce((cents, order) =>
    cents + Math.round(Number(order.amount) * 100), 0) / 100;
  const segments = directory.leads.statuses.map((status,i) => ({
    status, count: leads.filter(lead => lead.status === status).length, color: colors[i],
  }));
  let progress = 0;
  const gradient = segments.map(({ color, count }) => {
    const from = progress;
    progress += 100 * count / (leads.length || 1);
    return color + ' ' + from + '% ' + progress + '%';
  }).join(',');
  return <div className="mm-page">
    <PageTitle title="Marketplace overview" description={data.sample ? 'Local workspace with sample records and your saved changes.' : 'Track enquiries, manage listings and review recent changes.'}>
      {availableSections.length>0&&<select className="mm-secondary" aria-label="Import or export section" value={selectedSection} onChange={e=>setSection(e.target.value as Section)}>
        {availableSections.map(key=><option key={key} value={key}>{directory[key].title}</option>)}
      </select>}
      {availableSections.length>0&&user.role!=='subadmin'&&<>
        <Link className="mm-secondary" href={directory[selectedSection].url+'?import=1'}>Import</Link>
        <button className="mm-secondary" onClick={()=>downloadCsv(selectedSection,records[selectedSection],savedColumns(data, selectedSection))}>Export CSV</button>
      </>}
      {canAccessSection(user,'products')&&user.role!=='subadmin'&&<ProductActions/>}
      {canAccessSection(user,'leads')&&user.role!=='subadmin'&&<Link href="/admin/lead?new=1" className="mm-primary"><Plus size={16}/> Add lead</Link>}
    </PageTitle>
    <div className="mb-5 grid grid-cols-2 gap-3 md:gap-5 xl:grid-cols-4">
      {metrics.filter(({key})=>canAccessSection(user,key)).map(({ key, color, icon:Icon, detail }) => (
        <Link key={key} href={directory[key].url} className="mm-card group p-4 transition hover:border-teal-400 sm:p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-600">
            <span className={'grid size-9 place-items-center rounded-xl '+color}><Icon size={19}/></span>
            {directory[key].title}<ArrowUpRight size={16} className="ml-auto hidden text-slate-400 group-hover:text-teal-700 sm:inline"/>
          </div>
          <div className="mt-4 flex flex-wrap items-baseline gap-x-3">
            <strong className="text-3xl tracking-tight">{records[key].length.toLocaleString()}</strong>
            <span className="text-xs text-slate-500">{records[key].filter(row=>row.status===detail).length} {detail.toLowerCase()}</span>
          </div>
        </Link>
      ))}
    </div>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.9fr)_minmax(305px,1fr)]">
      {canAccessSection(user,'leads')&&<section className="mm-card overflow-hidden">
        <div className="flex items-center justify-between p-5">
          <h2 className="text-lg font-bold">Recent leads</h2>
          <Link href="/admin/lead" className="flex items-center gap-1 text-sm font-semibold text-teal-700">View all <ArrowRight size={15}/></Link>
        </div>
        {leads.length ? <div className="overflow-auto"><table className="mm-table">
          <thead><tr><th>Buyer</th><th className="hidden sm:table-cell">Enquiry</th><th>Status</th></tr></thead>
          <tbody>{leads.slice(0,5).map(lead => <tr key={lead.id}>
            <td><Link href={'/admin/lead?record='+lead.id} className="flex items-center gap-3 text-slate-900 hover:text-teal-700">
              <Avatar name={recordName(lead)}/><span className="min-w-0"><span className="block truncate font-semibold">{recordName(lead)}</span><span className="block text-xs text-slate-500">{lead.dateTime}</span></span>
            </Link></td>
            <td className="hidden sm:table-cell">{lead.product}</td><td><Badge status={lead.status}/></td>
          </tr>)}</tbody>
        </table></div> : <div className="p-10 text-center text-sm text-slate-500">Add a lead to start tracking enquiries.</div>}
      </section>}
      {canAccessSection(user,'leads')&&<section className="mm-card p-5">
        <h2 className="text-lg font-bold">Lead status</h2>
        <div className="mx-auto my-5 grid size-[148px] place-items-center rounded-full" style={{background:leads.length?'conic-gradient('+gradient+')':'#e8eef2'}}>
          <div className="grid size-[112px] place-content-center rounded-full bg-white text-center">
            <span className="text-3xl font-bold">{leads.length}</span><span className="text-xs text-slate-500">Total leads</span>
          </div>
        </div>
        {segments.map(item => <Link key={item.status} href={'/admin/lead?status='+encodeURIComponent(item.status)} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-50">
          <span className="size-2.5 rounded-full" style={{backgroundColor:item.color}}/>{item.status}
          <strong className="ml-auto text-slate-800">{item.count}</strong>
        </Link>)}
      </section>}
      {canAccessUrl(user,'/admin/maritime-categories') && <section className="mm-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Maritime categories</h2>
          <Link href="/admin/maritime-categories" className="flex items-center gap-1 text-sm font-semibold text-teal-700">Manage all {categories.length} <ArrowRight size={15}/></Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {categories.slice(0,3).map(item => <Link key={item.id} href={'/admin/maritime-categories?category='+item.id} className="group min-w-0">
            <div className="relative mb-2 aspect-[1.8] overflow-hidden rounded-lg bg-slate-100">
              <Image src={item.image} unoptimized={item.image.startsWith('/api/')} alt="" fill sizes="240px" className="object-cover transition group-hover:scale-105"/>
              {item.mediaType==='video' && <Video className="absolute right-2 top-2 rounded-md bg-black/60 p-1 text-white"/>}
            </div>
            <p className="truncate text-sm font-medium group-hover:text-teal-700">{item.name}</p>
          </Link>)}
        </div>
      </section>}
      {user.role!=='subadmin'&&<section className="mm-card p-5">
        <h2 className="mb-3 text-lg font-bold">Recent activity</h2>
        {data.activity.length ? data.activity.slice(0,4).map((entry,index) => <div className="border-t border-slate-100 py-2" key={index}>
          <p className="truncate text-sm font-medium">{entry.action}</p>
          <p className="text-xs text-slate-500">{entry.actor?entry.actor+' · ':''}{new Date(entry.at).toLocaleString()}</p>
        </div>) : <p className="text-sm leading-6 text-slate-500">Changes to team and marketplace records will appear here.</p>}
      </section>}
      {canAccessSection(user,'orders')&&<section className="mm-card p-5 xl:col-span-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Orders</h2>
          <Link href="/admin/orders" className="flex items-center gap-2 text-sm font-semibold text-teal-700">View orders <ArrowRight size={15}/></Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div><p className="text-sm text-slate-500">Revenue</p><strong className="text-xl">{sales.toLocaleString('en-US',{style:'currency',currency:'USD'})}</strong></div>
          {['Processing','Shipped','Completed'].map(status=><Link key={status} href={'/admin/orders?status='+status}>
            <p className="text-sm text-slate-500">{status}</p><strong className="text-xl">{records.orders.filter(row=>row.status===status).length}</strong>
          </Link>)}
        </div>
      </section>}
    </div>
    {(isSuperAdmin(user.role)||user.role==='admin')&&<section className="mm-card mt-5 flex flex-wrap items-center gap-3 p-5">
      <h2 className="mr-3 font-semibold">Quick actions</h2>
      {(['buyers','sellers','products','leads','admins','subadmins'] as const).filter(key=>isSuperAdmin(user.role)||user.role==='admin'&&!isTeam(key)).map(key=>
        key==='products' ? <ProductActions key={key}/> :
        <Link key={key} href={directory[key].url+'?new=1'} className="mm-secondary"><Plus size={15}/> Add {directory[key].singular}</Link>)}
    </section>}
  </div>;
}
