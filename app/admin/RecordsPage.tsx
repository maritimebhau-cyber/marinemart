'use client';

import { useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowDown, ArrowUp, CheckCircle2, ChevronLeft, ChevronRight, Download, Eye, ListFilter, Pencil, Plus, RefreshCw, Search, Trash2, Upload, X } from 'lucide-react';
import Image from 'next/image';
import { canAccessSection, directory, isSuperAdmin, isTeam, recordName, subadminScopeInfo, type Section, type Row } from './model';
import { recordFields, savedColumns } from './recordColumns';
import { useWorkspace } from './workspace';
import { Avatar, Badge, PageTitle, Warning } from './ui';
import RecordDialog, {type Editor} from './RecordDialog';
import { downloadCsv } from './csv';
import ImportDialog from './ImportDialog';
import ProductDeletePicker from '../component/ProductDeletePicker';
import { categoryHref } from '../component/Home/marineCategories';
import { isPublicSeller, sellerServiceLabels, serviceKey } from '../lib/sellerServices';

export default function RecordsPage({ section }: { section:Section }) {
  const params=useSearchParams();
  return <List key={params.toString()} section={section} record={params.get('record')} importOpen={params.has("import")} adding={params.has('new')}
    deleting={section==='products' && params.get('delete')==='1'} status={params.get('status') || ''} />;
}

function List({section,record,adding,deleting,status,importOpen}: {importOpen:boolean;section:Section; record:string|null; adding:boolean; deleting:boolean; status:string}) {
  const {data, update, refresh, busy}=useWorkspace();
  const config=directory[section];
  const rows=data.records[section];
  const isSubadmin=data.user.role==='subadmin';
  const permissionOnly=data.user.role==='admin'&&section==='subadmins';
  const canAdd=isSuperAdmin(data.user.role)||data.user.role==='admin'&&!['admins','subadmins'].includes(section);
  const canImport=!isSubadmin&&!permissionOnly&&section!=='admins';
  const canExport=!isSubadmin;
  const canEdit=isSuperAdmin(data.user.role)||data.user.role==='admin'&&section!=='admins';
  const canDelete=isSuperAdmin(data.user.role)||data.user.role==='admin'&&!isTeam(section)||isSubadmin&&section==='leads'&&data.user.permissions.includes('moderation');
  const canChangeStatus=!permissionOnly&&(!isSubadmin||canAccessSection(data.user,section)&&['products','sellers','leads'].includes(section));
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState(config.statuses.includes(status)?status:'');
  const [category,setCategory]=useState('');
  const [service,setService]=useState('');
  const [visibility,setVisibility]=useState('');
  const [days,setDays]=useState('');
  const [page,setPage]=useState(0);
  const [sort,setSort]=useState({key:'',asc:true});
  const [selected,setSelected]=useState<string[]>([]);
  const [editor,setEditor]=useState<Editor | undefined>(deleting && canDelete ? {mode:'delete',ids:[]} :
    adding&&canAdd?{mode:'add',ids:[]}:record && rows.some(r=>r.id===record)?{mode:'view',ids:[record]}:undefined);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [importing,setImporting]=useState(importOpen&&canImport);
  const table = useRef<HTMLTableElement>(null);
  const size=Number(data.settings.pageSize);
  const query=search.trim().toLowerCase();
  const isProduct=section==='products';
  const isSeller=section==='sellers';
  const categoriesById = new Map(data.categories.map(item => [item.id, item]));
  const directoryCategory = isSeller ? categoriesById.get(category) : undefined;
  const listed = (row: Row) => isPublicSeller(row) && categoriesById.has(row.categoryId);
  const categoryRows = directoryCategory ? rows.filter(row => row.categoryId === directoryCategory.id) : [];
  const services = new Map<string, string>();
  if (directoryCategory) {
    for (const row of categoryRows) {
      for (const label of sellerServiceLabels(row, directoryCategory)) {
        if (!services.has(serviceKey(label))) services.set(serviceKey(label), label);
      }
    }
  }
  const matchesService = (row: Row) => !service || !directoryCategory ||
    sellerServiceLabels(row, directoryCategory).some(label => serviceKey(label) === serviceKey(service));
  const publicCount = categoryRows.filter(row => listed(row) && matchesService(row)).length;
  const filtered=rows.filter(row=>{
    if(filter && filter!==row.status) return false;
    if(isProduct && category && category!==row.category) return false;
    if(isSeller && category && category!==(categoriesById.has(row.categoryId) ? row.categoryId : 'unassigned')) return false;
    if(visibility && listed(row)!==(visibility==='public')) return false;
    if(!matchesService(row)) return false;
    if(days) {
      const cutoff=new Date();
      cutoff.setHours(0,0,0,0);
      cutoff.setDate(cutoff.getDate()-Number(days)+1);
      if(!row.date || new Date(row.date+'T00:00:00')<cutoff) return false;
    }
    return !query || Object.values(row).some(value=>value.toLowerCase().includes(query));
  });
  if(sort.key) filtered.sort((a,b)=>(a[sort.key]||'').localeCompare(b[sort.key]||'',undefined,{numeric:true})*(sort.asc?1:-1));
  const pages=Math.max(Math.ceil(filtered.length/size),1);
  const activePage=Math.min(page,pages-1);
  const visible=filtered.slice(activePage*size,(activePage+1)*size);
  const checked=visible.length>0 && visible.every(row=>selected.includes(row.id));
  function resetPage(){setPage(0);setSelected([]);}
  function clear(){setSearch('');setFilter('');setCategory('');setService('');setVisibility('');setDays('');resetPage();}
  function open(mode:Editor['mode'],row?:Row) {
    setMessage('');setError('');setEditor({mode,ids:row?[row.id]:[]});
  }
  function close(saved?:string) {
    setEditor(undefined);
    if(adding||record||deleting) window.history.replaceState(null,'',config.url);
    if (saved) {
      setMessage(saved);
      if (isSeller) resetPage();
      else clear();
    }
  }
  async function changeStatus(ids:string[], value:string) {
    if(!value) return;
    try {
      await update({op:'status',section,ids,fields:{status:value}});
      setSelected([]);setMessage('Status updated.');setError('');
    } catch(reason) {setError(reason instanceof Error?reason.message:'Status update failed.');}
  }
  async function changeListing(row: Row) {
    const publish = row.directoryListed !== 'Yes';
    if (publish && !window.confirm(`Show ${row.name} publicly in ${row.category}? Only the company name, business type, country and listed services will appear. The account stays pending.`)) return;
    try {
      await update({ op: 'sellerListing', section: 'sellers', ids: [row.id], fields: { listed: publish ? 'Yes' : 'No' } });
      setMessage(publish ? 'Company listed publicly. Account still pending.' : 'Company hidden from the category page.');
      setError('');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Listing update failed.'); }
  }
  const imported = savedColumns(data, section);
  const labels = new Map(recordFields(section, imported).map(field => [field.key, field.label]));
  labels.set('status', 'Status');
  if (section==='subadmins') labels.set('permissions','Permissions');
  const detailColumns = [...new Set([...imported, ...config.columns])].filter(key => key !== 'name');
  const displayColumns = ['name', ...detailColumns, 'status'];
  const wide = detailColumns.length > config.columns.length;
  const activeFilters=Boolean(query||filter||category||visibility||days);
  return <div className="mm-page">
    <PageTitle title={config.title} description={config.subtitle}>
      <button className="mm-icon" aria-label="Refresh records" onClick={async()=>{await refresh();setSelected([]);}} disabled={busy}><RefreshCw size={17}/></button>
      {canImport&&<button className="mm-secondary" onClick={()=>setImporting(true)}><Upload size={16}/> Import</button>}
      {canExport&&<button className="mm-secondary" onClick={()=>downloadCsv(section,filtered,imported)} disabled={!filtered.length}><Download size={16}/> Export CSV</button>}
      {canAdd&&<button className="mm-primary" onClick={()=>open('add')}><Plus size={17}/> Add {config.singular}</button>}
      {isProduct&&canDelete&&<button className="mm-secondary !text-rose-700" disabled={busy} onClick={()=>open('delete')}><Trash2 size={16}/> Delete product</button>}
    </PageTitle>
    {message && <p role="status" className="mb-4 flex items-center gap-2 rounded-lg bg-teal-50 px-4 py-2 text-sm font-medium text-teal-800">
      <CheckCircle2 size={17}/>{message}<button className="ml-auto p-1" aria-label="Dismiss" onClick={()=>setMessage('')}><X size={16}/></button>
    </p>}
    <Warning message={error}/>
    <div className="mm-card overflow-hidden">
      <div className="flex gap-5 overflow-x-auto border-b border-slate-200 px-5">
        {['',...config.statuses,'Deleted'].map(value=><button key={value} aria-pressed={filter===value} onClick={()=>{setFilter(value);resetPage();}}
          className={'flex shrink-0 items-center gap-2 border-b-2 py-4 text-sm font-semibold '+(filter===value?'border-teal-700 text-teal-700':'border-transparent text-slate-500 hover:text-slate-900')}>
          {value||'All'} <span className={'rounded-md px-1.5 py-0.5 text-xs '+(filter===value?'bg-teal-50':'bg-slate-100')}>{value?rows.filter(r=>r.status===value).length:rows.length}</span>
        </button>)}
      </div>
      <div className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-3 text-slate-400" size={17}/>
          <input type="search" aria-label={'Search '+config.title.toLowerCase()} value={search} onChange={e=>{setSearch(e.target.value);resetPage();}}
            placeholder={'Search '+config.title.toLowerCase()} className="mm-input !pl-10"/>
        </div>
        {(isProduct || isSeller) && (
          <select aria-label="Category" className="mm-input !w-auto max-w-full sm:max-w-60" value={category} onChange={event=>{setCategory(event.target.value);setService('');resetPage();}}>
            <option value="">All categories</option>
            {isSeller ? <>
              <option value="unassigned">No matching category</option>
              {data.categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </> : Array.from(new Set(rows.map(r=>r.category))).map(value=><option key={value}>{value}</option>)}
          </select>
        )}
        {isSeller && <>
          {directoryCategory && (services.size > 0 || service) && (
            <select aria-label="Service" className="mm-input !w-auto max-w-full sm:max-w-56" value={services.get(serviceKey(service)) ?? service}
              onChange={event=>{setService(event.target.value);resetPage();}}>
              <option value="">All services</option>
              {service && !services.has(serviceKey(service)) && <option>{service}</option>}
              {[...services.values()].sort().map(label => <option key={label}>{label}</option>)}
            </select>
          )}
          <select aria-label="Category listing" className="mm-input !w-auto" value={visibility}
            onChange={event=>{setVisibility(event.target.value);resetPage();}}>
            <option value="">All listings</option>
            <option value="public">Public</option>
            <option value="hidden">Hidden</option>
          </select>
          {directoryCategory && <a className="mm-secondary" href={categoryHref(directoryCategory.id, service)}
            target="_blank" rel="noreferrer">View category ({publicCount} public)</a>}
        </>}
        {isProduct && (
          <select aria-label="Date range" className="mm-input !w-auto" value={days} onChange={event=>{setDays(event.target.value);resetPage();}}>
            <option value="">All dates</option><option value="1">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option>
          </select>
        )}
        {activeFilters && <button className="flex items-center gap-1 text-sm font-medium text-teal-700" onClick={clear}><ListFilter size={15}/> Clear filters</button>}
        {wide && <select className="mm-input ml-auto max-w-60 max-[700px]:hidden" aria-label="Jump to column" value=""
          onChange={event => {
            const index = displayColumns.indexOf(event.target.value);
            const header = table.current?.tHead?.rows[0].cells[index];
            if (index === 0) table.current?.parentElement?.scrollTo({ left: 0 });
            else header?.scrollIntoView({ block: 'nearest', inline: 'center' });
            header?.querySelector('button')?.focus({ preventScroll: true });
          }}>
          <option value="" disabled>Jump to column ({displayColumns.length})</option>
          {displayColumns.map(key => <option key={key} value={key}>{labels.get(key)}</option>)}
        </select>}
      </div>
      {isProduct && canDelete && selected.length>0 && <div className="flex flex-wrap items-center gap-3 bg-slate-100 px-4 py-3 text-sm">
        <b>{selected.length} selected</b>
        <select disabled={busy} className="mm-input !w-auto" value="" aria-label="Bulk status" onChange={e=>changeStatus(selected,e.target.value)}>
          <option value="">Change status</option>{config.statuses.map(v=><option key={v}>{v}</option>)}
        </select>
        <button className="font-semibold text-rose-700" onClick={()=>setEditor({mode:'delete',ids:selected})}>Move selected to Deleted</button>
        <button className="ml-auto" onClick={()=>setSelected([])}>Clear selection</button>
      </div>}
      <div className="overflow-x-auto">
        <table ref={table} className={'mm-table mm-responsive' + (wide ? ' mm-wide' : '')}>
          <thead><tr>
            {displayColumns.map(column=><th key={column} aria-sort={sort.key===column?sort.asc?'ascending':'descending':'none'}>
              <div className="flex items-center gap-3">
                {column==='name' && isProduct && canDelete && <input type="checkbox" aria-label="Select all on page" checked={checked} onChange={()=>setSelected(checked?selected.filter(id=>!visible.some(r=>r.id===id)):Array.from(new Set([...selected,...visible.filter(r=>r.status!=='Deleted').map(r=>r.id)])))}/>}
                <button className="flex items-center gap-1" onClick={()=>{setSort({key:column,asc:column!==sort.key||!sort.asc});setPage(0);}}>
                  {labels.get(column)}
                  {sort.key===column && (sort.asc?<ArrowUp size={14}/>:<ArrowDown size={14}/>)}
                </button>
              </div>
            </th>)}<th className="text-right">Actions</th>
          </tr></thead>
          <tbody>{visible.map(record => {
            // A fallback label for incomplete imports is never a public company name.
            const row: Row = record.name ? record : { ...record, name: recordName(record) };
            return <tr key={row.id}>
            <td>
              <div className="flex min-w-0 items-center gap-3">
                {isProduct && canDelete && row.status!=='Deleted' && <input type="checkbox" className="shrink-0" aria-label={'Select '+row.name} checked={selected.includes(row.id)} onChange={()=>setSelected(selected.includes(row.id)?selected.filter(id=>id!==row.id):[...selected,row.id])}/>}
                {isProduct && row.image?<Image unoptimized src={'/api/admin/files/'+row.image} width={36} height={36} className="size-9 shrink-0 rounded-lg object-cover" alt=""/>:<Avatar name={row.name}/>}
                <div className="min-w-0">
                  <button onClick={()=>open('view',row)} className="block text-left">
                    <span className="line-clamp-2 font-semibold text-slate-900 hover:text-teal-700">{row.name}</span>
                    {!imported.includes(config.secondary) && row[config.secondary]!==row.name && <span className="block max-w-[205px] truncate text-xs text-slate-500">{row[config.secondary]}</span>}
                  </button>
                  {isSeller && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium">
                      {listed(record) ? <a className="text-teal-700 hover:underline" href={categoryHref(row.categoryId)}
                        target="_blank" rel="noreferrer">Public listing</a> : <span className="text-slate-500">Hidden</span>}
                      {canEdit && row.status === 'Pending' && <>
                        <button className="text-teal-700 hover:underline" disabled={busy} onClick={() => open('listing',row)}>Edit listing</button>
                        {(row.directoryListed === 'Yes' || (categoriesById.has(row.categoryId) && record.name?.trim())) &&
                          <button className="text-teal-700 hover:underline" disabled={busy} onClick={() => changeListing(row)}>
                            {row.directoryListed === 'Yes' ? 'Hide public listing' : 'List publicly'}
                          </button>}
                      </>}
                    </div>
                  )}
                </div>
              </div>
            </td>
            {detailColumns.map(key=><td key={key} data-label={labels.get(key)}>
              {key==='phone' && row.phone?<a className="whitespace-nowrap hover:text-teal-700" href={'tel:'+row.phone}>{row.phone}</a>:
                key==='permissions'?((row.permissions||'').split(',').filter(Boolean).map(scope=>subadminScopeInfo[scope as keyof typeof subadminScopeInfo]?.label).filter(Boolean).join(', ')||'No access'):
                wide ? <span className="line-clamp-2" title={row[key]}>{row[key]||'—'}</span> : row[key]||'—'}
            </td>)}
            <td data-label="Status">
              <div className="relative inline-block">
                <Badge status={row.status}/>
                {canChangeStatus&&<select className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label={'Status for '+row.name} value={row.status==='Deleted'?'__restore__':row.status} disabled={busy||isSubadmin&&row.status!=='Pending'&&section!=='leads'} onChange={e=>changeStatus([row.id],e.target.value)}>
                  {row.status==='Deleted'&&<option value="__restore__">Restore as {row.deletedStatus||config.statuses[0]}</option>}
                  {(isSubadmin&&section==='products'?['Active','Inactive']:isSubadmin&&section==='sellers'?['Active','Blocked']:config.statuses).map(v=><option key={v}>{v}</option>)}
                </select>}
              </div>
            </td>
            <td className="mm-actions">
              <div className="flex justify-end">
                <button className="mm-icon" aria-label={'View '+row.name} title="View" onClick={()=>open('view',row)}><Eye size={16}/></button>
                {canEdit&&row.status!=='Deleted'&&<button className="mm-icon" aria-label={'Edit '+row.name} title="Edit" onClick={()=>open('edit',row)}><Pencil size={16}/></button>}
                {canDelete&&row.id!=='configured-subadmin'&&row.status!=='Deleted'&&<button className={isProduct?'flex items-center gap-1 rounded-lg px-2 text-sm font-semibold text-rose-700 hover:bg-rose-50':'mm-icon hover:!text-rose-700'} aria-label={'Delete '+row.name} title="Delete" onClick={()=>open('delete',row)}><Trash2 size={16}/>{isProduct&&'Delete'}</button>}
              </div>
            </td>
          </tr>;
          })}</tbody>
        </table>
      </div>
      {!visible.length && <div className="p-10 text-center text-sm text-slate-600">
        <p className="mb-3 font-semibold">{activeFilters?'No matching records':'No '+config.title.toLowerCase()+' yet'}</p>
        {activeFilters?<button className="text-teal-700 underline" onClick={clear}>Clear filters</button>:canAdd&&<button className="text-teal-700 underline" onClick={()=>open('add')}>Add {config.singular}</button>}
      </div>}
      <footer className="flex items-center justify-between gap-2 px-4 py-3 text-xs text-slate-500">
        <span>{filtered.length?activePage*size+1:0}–{Math.min((activePage+1)*size,filtered.length)} of {filtered.length} records</span>
        <div className="flex items-center gap-1"><button aria-label="Previous page" disabled={!activePage} className="mm-icon" onClick={()=>setPage(activePage-1)}><ChevronLeft size={17}/></button>
          {activePage+1} / {pages}
          <button aria-label="Next page" disabled={activePage+1>=pages} className="mm-icon" onClick={()=>setPage(activePage+1)}><ChevronRight size={17}/></button>
        </div>
      </footer>
    </div>
    {isProduct && canDelete && editor?.mode==='delete' && !editor.ids.length
      ? <ProductDeletePicker products={rows} choose={id=>setEditor({mode:'delete',ids:[id]})} close={()=>close()}/>
      : editor && <RecordDialog editor={editor} section={section} change={setEditor} close={close}/>}
    {importing && canImport && <ImportDialog section={section} close={count=>{
      setImporting(false);
      if(count) {clear();setError('');setMessage(count+(count===1?' record':' records')+' imported.');}
    }}/>}
  </div>;
}
