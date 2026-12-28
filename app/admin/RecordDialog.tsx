'use client';

import { useState, type FormEvent } from 'react';
import { Download, LoaderCircle, Pencil, Save, Trash2 } from 'lucide-react';
import { directory, isTeam, recordName, subadminScopeInfo, subadminScopes, type Row, type Section } from './model';
import { recordFields, savedColumns } from './recordColumns';
import { Badge, Dialog, Warning } from './ui';
import { useWorkspace } from './workspace';
import { listedServices, sellerListingFields, serviceKey } from '../lib/sellerServices';

export type Editor = { mode:'add'|'view'|'edit'|'listing'|'delete'; ids:string[] };
const filePath = (file: string) => '/api/admin/files/' + file;

export default function RecordDialog({ section, editor, close, change }: {
  section:Section; editor:Editor; close:(message?:string)=>void; change:(value:Editor)=>void;
}) {
  const { data, update, busy } = useWorkspace();
  const config = directory[section];
  const { mode, ids } = editor;
  const listing = mode === 'listing' && section === 'sellers';
  const fields = listing ? sellerListingFields.map(key => config.fields.find(field => field.key === key)!) :
    recordFields(section, savedColumns(data, section));
  const row = data.records[section].find(item=>item.id===ids[0]);
  const permissionOnly=section==='subadmins'&&(data.user.role==='admin'||row?.id==='configured-subadmin');
  const [categoryName, setCategoryName] = useState(row?.category ?? '');
  const category = data.categories.find(item => item.name.toLowerCase() === categoryName.trim().toLowerCase());
  const [error,setError] = useState('');
  const [changed,setChanged] = useState(false);
  const { settings } = data;
  const today = new Date().toISOString().slice(0,10);
  const initial: Record<string,string> = {
    date:today, dateTime:new Date().toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}),
    uploadedBy:data.user.name, spamScore:'0', enquiries:'0',
  };
  const label = config.singular;
  const title = mode==='delete' ? 'Move ' + (ids.length>1 ? ids.length+' records' : label) + ' to Deleted?' :
    listing ? 'Edit category listing' : mode==='view' ? config.title + ' / Details' : (mode==='add'?'Add ':'Edit ')+label;
  function cancel() {
    if (!busy && (!changed || window.confirm('Discard unsaved changes?'))) close();
  }
  async function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      if (mode==='delete') {
        await update({section,op:'delete',ids});
        close(ids.length>1?'Records moved to Deleted.':'Record moved to Deleted.');
        return;
      }
      const fields: Record<string,string> = {};
      const files = new FormData();
      let password = '';
      const form = new FormData(event.currentTarget);
      form.forEach((value,key)=>{
        if (key==='password') password=String(value);
        else if (typeof value === 'string' && !key.startsWith('remove-')) fields[key]=value;
        else if (typeof value==='string'||value.size) files.append(key,value);
      });
      if (section==='subadmins') fields.permissions=form.getAll('permissions').join(',');
      if (section === 'sellers' && category) {
        fields.listedServices = listedServices(form.getAll('listedServices').join('\n')).join('\n');
      }
      if (listing) {
        fields.listed = form.has('listed') ? 'Yes' : 'No';
        await update({op:'sellerListing', section, fields, ids});
        close(fields.listed === 'Yes' ? fields.name + ' is listed in ' + fields.category + '.' : 'Listing saved privately.');
        return;
      }
      await update({op:'save',section,fields,ids,password},files);
      close(section==='subadmins'&&permissionOnly?'Sub-admin permissions saved.':fields.name+' saved.');
    } catch (reason) { setError(reason instanceof Error ? reason.message:'Save failed.'); }
  }
  const categories = Array.from(new Set([...data.categories.map(c=>c.name), ...data.records.products.map(r=>r.category),
    'Safety Equipment','Fire Safety','Electrical Safety','Chemical Safety']));
  const current = row || ({} as Row);
  return <Dialog title={title} close={cancel}>
    {mode==='view' && row ? <>
      <div className="p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="break-words text-xl font-semibold">{recordName(row)}</h3><Badge status={row.status}/>
        </div>
        <dl className="grid gap-4 sm:grid-cols-2">
          {fields.filter(f=>f.key!=='name' && row[f.key]).map(f=>{
            const value=row[f.key];
            return <div key={f.key} className={f.type==='textarea'?'sm:col-span-2':'min-w-0'}>
              <dt className="mb-1 text-xs font-semibold text-slate-500">{f.label}</dt>
              <dd className="whitespace-pre-wrap break-words text-sm">
                {f.type==='file'? <a className="inline-flex items-center gap-2 font-semibold text-teal-700" href={filePath(value)} download={f.key+'.'+value.split('.').pop()}><Download size={15}/> Download</a> :
                f.type==='email'||f.type==='tel'?<a className="text-teal-700 hover:underline" href={(f.type==='email'?'mailto:':'tel:')+value}>{value}</a>:value}
              </dd>
            </div>;
          })}
          {section==='subadmins'&&<div className="sm:col-span-2">
            <dt className="mb-1 text-xs font-semibold text-slate-500">Assigned permissions</dt>
            <dd className="text-sm">{(row.permissions||'').split(',').filter(Boolean).map(scope=>subadminScopeInfo[scope as keyof typeof subadminScopeInfo]?.label).filter(Boolean).join(', ')||'No permissions assigned'}</dd>
          </div>}
        </dl>
      </div>
      <div className="flex justify-end gap-2 border-t p-4">
        <button className="mm-secondary" onClick={cancel}>Close</button>
        <button className="mm-primary" onClick={()=>change({mode:'edit',ids})}><Pencil size={15}/> Edit {label}</button>
      </div>
    </> : <form onSubmit={save} onChange={()=>setChanged(true)}>
      <fieldset disabled={busy} className="min-w-0">
        <div className="p-5">
          {mode==='delete' ? <p className="break-words text-sm leading-6">This moves <strong>{ids.length===1?recordName(current):ids.length+' selected records'}</strong> to Deleted. A Super Admin can restore it later.</p> :
            <div className="grid gap-4 sm:grid-cols-2">
              {!permissionOnly&&fields.map(f=>{
                const value = row ? row[f.key] : initial[f.key];
                const attributes = {name:f.key,required:listing ? f.key === 'name' || f.key === 'category' : f.required,defaultValue:value || ''};
                // A number input would silently clear imported text such as "Unknown".
                const inputType = f.key === 'yearEstablished' && value && !/^\d+$/.test(value) ? 'text' : f.type || 'text';
                if (f.key === 'listedServices' && category) {
                  const moved = row?.categoryId !== category.id && data.categories.some(item => item.id === row?.categoryId);
                  const saved = moved ? [] : listedServices(row?.listedServices);
                  const selected = new Set(saved.map(serviceKey));
                  const suggested = new Set(category.services.map(serviceKey));
                  const additional = saved.filter(service => !suggested.has(serviceKey(service)));
                  return <fieldset key={category.id} className="sm:col-span-2">
                    <legend className="text-sm font-semibold">{f.label}</legend>
                    <p className="mt-1 text-xs text-slate-500">Select or add the services this seller offers. Leave blank to list only under the main category.</p>
                    {moved && row?.listedServices && <p className="mt-1 text-xs text-amber-800">Saving will replace the services from the previous category.</p>}
                    <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                      {category.services.map((service, index) => (
                        <label className="flex items-start gap-2" key={index}>
                          <input type="checkbox" className="mt-1" name={f.key} value={service} defaultChecked={selected.has(serviceKey(service))} />
                          {service}
                        </label>
                      ))}
                    </div>
                    <label className="mm-field mt-3">
                      Additional services (one per line)
                      <textarea name={f.key} rows={3} maxLength={5000} defaultValue={additional.join('\n')} />
                    </label>
                  </fieldset>;
                }
                if ((section === 'products' || section === 'sellers') && f.key === 'category') {
                  const categoryNames = data.categories.map(item => item.name);
                  const options = value && !categoryNames.includes(value) ? [...categoryNames, value] : categoryNames;
                  return <label key={f.key} className="mm-field">
                    {f.label}{f.required ? ' *' : ''}
                    <select {...attributes} onChange={event => setCategoryName(event.target.value)}>
                      <option value="">Select a maritime category</option>
                      {options.map(name => <option key={name} value={name}>{name}</option>)}
                    </select>
                  </label>;
                }
                if (f.type==='file') return <div className="space-y-2 sm:col-span-2" key={f.key}>
                  <label className="mm-field">{f.label}{f.required?' *':''}
                    <input type="file" name={f.key} required={f.required && !value} accept={section==='products'?'.jpg,.jpeg,.png':'.jpg,.jpeg,.png,.pdf'}/>
                  </label>
                  <p className="text-xs text-slate-500">JPEG or PNG{section==='sellers'?' or PDF':''}, up to 5 MB.</p>
                  {value && <div className="flex flex-wrap items-center gap-4 text-xs">
                    <a className="text-teal-700 underline" href={filePath(value)} download>Download current file</a>
                    {!f.required && <label className="flex items-center gap-1"><input type="checkbox" name={'remove-'+f.key}/> Remove file</label>}
                  </div>}
                </div>;
                return <label key={f.key} className={'mm-field '+(f.type==='textarea'?'sm:col-span-2':'')}>
                  {f.label}{attributes.required?' *':''}
                  {f.choices ? <select {...attributes}>
                    <option value="">Select one</option>
                    {value && !f.choices.includes(value) && <option value={value}>{value}</option>}
                    {f.choices.map(choice=><option key={choice}>{choice}</option>)}
                  </select> :
                    f.type==='textarea'? <textarea rows={3} maxLength={5000} {...attributes}/> :
                    <input {...attributes} type={inputType} autoComplete="off" maxLength={f.key==='gstin'?15:250}
                      min={f.key==='yearEstablished'?1800:0}
                      max={f.key==='spamScore'?100:f.key==='yearEstablished'?new Date().getFullYear():undefined}
                      list={f.key==='category'?'category-options':f.key==='subCategory'?'service-options':undefined}/>}
                </label>;
              })}
              {section === 'leads' && <datalist id="category-options">{categories.filter(Boolean).map(category=><option key={category} value={category}/>)}</datalist>}
              {section === 'products' && <datalist id="service-options">{Array.from(new Set(data.records.products.map(item=>item.subCategory).filter(Boolean))).map(value=><option key={value} value={value}/>)}</datalist>}
              {section==='subadmins'&&<fieldset className="sm:col-span-2">
                <legend className="text-sm font-semibold">Permissions</legend>
                <p className="mt-1 text-xs leading-5 text-slate-500">New sub-admins start with no access. Select only the work they need.</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {subadminScopes.map(scope=><label key={scope} className="flex items-start gap-2 rounded-lg border border-slate-200 p-3 text-sm">
                    <input className="mt-1" type="checkbox" name="permissions" value={scope} defaultChecked={(row?.permissions||'').split(',').includes(scope)} />
                    <span><span className="block font-semibold">{subadminScopeInfo[scope].label}</span><span className="text-xs text-slate-500">{subadminScopeInfo[scope].description}</span></span>
                  </label>)}
                </div>
              </fieldset>}
              {listing ? (
                <div className="self-end rounded-lg bg-teal-50 p-3 text-sm text-teal-950 sm:col-span-2">
                  <label className="flex items-center gap-2 font-semibold">
                    <input type="checkbox" name="listed" defaultChecked={row?.directoryListed === 'Yes'} />
                    Show on category page
                  </label>
                  <p className="mt-1 text-xs leading-5">Only the company name, business type, country and services will be public. The account stays pending.</p>
                </div>
              ) : !permissionOnly&&section === 'products' && data.user.role === 'superadmin' ? (
                <label className="mm-field">Status
                  <span className="flex h-10 items-center rounded-lg border border-teal-200 bg-teal-50 px-3 text-sm font-semibold text-teal-800">
                    Active on save · visible in the buyer catalog
                  </span>
                </label>
              ) : !permissionOnly&&(
                <label className="mm-field">Status
                  <select name="status" defaultValue={section === 'products' ? 'Active' : row?.status || config.statuses[0]}>
                    {config.statuses.map(status=><option key={status}>{status}</option>)}
                  </select>
                </label>
              )}
              {!permissionOnly&&section === 'products' && data.user.role !== 'superadmin' && <p className="self-end pb-2 text-xs leading-5 text-slate-500">
                Products saved here default to Active and appear in the buyer catalog.
              </p>}
              {!listing && section === 'sellers' && <p className="self-end text-xs leading-5 text-slate-500">
                Active sellers appear in their category automatically. Use Edit listing to publish a pending seller. Blocked sellers stay hidden.
              </p>}
              {!permissionOnly&&isTeam(section) && <>
                <label className="mm-field">{row?'New password':'Password'}<input name="password" type="password" autoComplete="new-password" minLength={settings.minPassword} maxLength={72} /></label>
                <p className="text-xs leading-5 text-slate-600 sm:col-span-2">
                  {row?'Leave blank to keep current credentials.':'Set a password to enable staff sign-in.'} Use {settings.minPassword}+ characters
                  {settings.requireNumbers?', a number':''}{settings.requireUppercase?', an uppercase letter':''}{settings.requireSpecial?', a symbol':''}.
                  {data.user.local?' Local development uses automatic admin access.':''}
                </p>
              </>}
            </div>}
          <Warning message={error}/>
        </div>
        <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t bg-white p-4">
          <button type="button" className="mm-secondary" onClick={cancel}>Cancel</button>
          <button className={mode==='delete'?'mm-danger':'mm-primary'} type="submit">
            {busy?<LoaderCircle className="animate-spin" size={16}/>:mode==='delete'?<Trash2 size={16}/>:<Save size={16}/>}
            {mode==='delete'?'Move to Deleted':mode==='add'?'Add '+label:'Save changes'}
          </button>
        </div>
      </fieldset>
    </form>}
  </Dialog>;
}
