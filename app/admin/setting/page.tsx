'use client';

import { useState } from 'react';
import JsonTransfer from '../JsonTransfer';
import { settings } from '../preferences';
import { Bell, Database, Download, LayoutGrid, RotateCcw, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { defaults, type Preferences } from '../model';
import { useWorkspace } from '../workspace';
import { Dialog, PageTitle, Warning } from '../ui';

const notifications = [
  ['notifyLeads','New leads'], ['notifyBuyers','Flagged buyers'],
  ['notifySellers','Sellers awaiting approval'], ['notifyProducts','Products awaiting approval'],
] as const;
const requirements = [
  ['requireNumbers','Require a number'],['requireUppercase','Require an uppercase letter'],['requireSpecial','Require a symbol'],
] as const;
type BackupAction = { op:'restore'|'deleteBackup'; id:string };

export default function Settings() {
  const {data, busy, update}=useWorkspace();
  const [draft, setDraft]=useState(data.settings);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [pending,setPending]=useState<BackupAction>();
  const dirty=JSON.stringify(data.settings)!==JSON.stringify(draft);
  function change(values:Partial<Preferences>) {
    setDraft({...draft,...values});setMessage('');setError('');
  }
  function toggle(key: keyof Preferences, title:string) {
    return <label key={key} className="flex cursor-pointer items-center justify-between gap-4 border-t border-slate-100 py-3 text-sm font-medium">
      {title}
      <input type="checkbox" role="switch" checked={Boolean(draft[key])} onChange={e=>change({[key]:e.target.checked})}/>
    </label>;
  }
  async function apply(op:'settings'|'backup'|'restore'|'deleteBackup') {
    setError('');setMessage('');
    try {
      await update(op==='settings'?{op,preferences:draft}:{op,ids:pending?[pending.id]:[]});
      setMessage({settings:'Settings saved.',backup:'Backup created.',restore:'Backup restored.',deleteBackup:'Backup deleted.'}[op]);
      if(op==='restore') window.location.reload();
    } catch(reason) {setError(reason instanceof Error?reason.message:'Unable to save.');}
    finally {setPending(undefined);}
  }
  return <div className="mm-page">
    <form onSubmit={event=>{event.preventDefault();void apply('settings');}}>
      <PageTitle title="Settings" description="Manage your admin workspace, staff access and backups.">
        <JsonTransfer name="settings" value={draft} error={setError} busy={busy} load={value=>{
          change(settings.parse(value));
          setMessage('Settings loaded. Review and save any changes.');
        }}/>
        {dirty && <span className="mr-2 text-sm font-semibold text-amber-700">Unsaved changes</span>}
        <button type="button" disabled={busy} className="mm-secondary" onClick={()=>change(defaults)}><RotateCcw size={15}/> Use defaults</button>
        <button type="submit" disabled={busy||!dirty} className="mm-primary"><Save size={16}/> Save changes</button>
      </PageTitle>
      <Warning message={error}/>
      {message && <p role="status" className="mb-4 rounded-lg bg-teal-50 p-3 text-sm text-teal-800">{message}</p>}
      <fieldset disabled={busy} className="grid min-w-0 gap-5 xl:grid-cols-2">
        <div className="grid min-w-0 gap-5">
          <section className="mm-card p-5 sm:p-6">
            <h2 className="mb-5 flex items-center gap-2 text-lg font-bold"><LayoutGrid size={20} className="text-teal-700"/> Workspace</h2>
            <label className="mm-field mb-4">Records per page
              <select value={draft.pageSize} onChange={event=>change({pageSize:event.target.value})}>
                {['10','20','50'].map(value=><option key={value}>{value}</option>)}
              </select>
            </label>
            {toggle('compact','Compact tables')}
          </section>
          <section className="mm-card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Bell size={20} className="text-teal-700"/> Notifications</h2>
            <p className="mb-4 mt-2 text-sm text-slate-600">Choose which items appear in the admin notification menu.</p>
            {notifications.map(([key,title])=>toggle(key,title))}
          </section>
        </div>
        <section className="mm-card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold"><ShieldCheck size={20} className="text-teal-700"/> Access and security</h2>
          <p className="my-4 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600">
            {data.user.local?'This local server allows access without a password. Configure the server key and account passwords to require sign-in.':'The owner signs in as superadmin. Admin and Sub Admin use their own usernames and passwords. Staff accounts use an email address and password.'}
          </p>
          <label className="mm-field mb-4">Session length in minutes
            <input type="number" required min={5} max={1440} value={draft.sessionMinutes||''} onChange={e=>change({sessionMinutes:Number(e.target.value)})}/>
          </label>
          <label className="mm-field mb-4">Minimum password length
            <input type="number" required min={8} max={64} value={draft.minPassword||''} onChange={e=>change({minPassword:Number(e.target.value)})}/>
          </label>
          <p className="my-4 text-sm text-slate-600">Password rules apply to new and updated staff passwords.</p>
          {requirements.map(([key,title])=>toggle(key,title))}
        </section>
      </fieldset>
    </form>
    <section className="mm-card mt-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 text-lg font-bold"><Database className="text-teal-700" size={20}/> Marketplace backups</h2>
        <button className="mm-secondary" disabled={busy||dirty} onClick={()=>apply('backup')}>Create backup</button>
      </div>
      <p className="my-4 max-w-3xl text-sm leading-6 text-slate-600">
        Server backups include buyers, sellers, products, orders, leads, their files and saved settings. Team accounts and homepage categories are managed separately. JSON downloads contain records and settings only.
      </p>
      {dirty && <p className="mb-3 text-sm text-amber-700">Save settings before managing backups.</p>}
      {data.backups.length===0 && <p className="border-t pt-4 text-sm text-slate-500">No backups yet.</p>}
      {data.backups.map(item=><div className="flex flex-wrap items-center gap-3 border-t py-3 text-sm" key={item.id}>
        <div className="mr-auto"><p className="font-semibold">{new Date(item.at).toLocaleString()}</p><p className="text-xs text-slate-500">{(item.size/1024).toFixed(1)} KB</p></div>
        <a className="mm-secondary" download href={'/api/admin/workspace?backup='+item.id}><Download size={15}/> JSON</a>
        <button className="mm-secondary" disabled={busy||dirty} onClick={()=>setPending({id:item.id,op:'restore'})}>Restore</button>
        <button className="mm-icon" aria-label="Delete backup" disabled={busy||dirty} onClick={()=>setPending({id:item.id,op:'deleteBackup'})}><Trash2 size={16}/></button>
      </div>)}
    </section>
    {pending && <Dialog title={pending.op==='restore'?'Restore backup?':'Delete backup?'} close={()=>setPending(undefined)}>
      <p className="p-5 text-sm">{pending.op==='restore'?'This will replace current marketplace records, attached files and settings with the selected backup.':'This permanently deletes the selected backup.'}</p>
      <div className="flex justify-end gap-2 border-t p-4">
        <button className="mm-secondary" onClick={()=>setPending(undefined)}>Cancel</button>
        <button className="mm-danger" disabled={busy} onClick={()=>apply(pending.op)}>{pending.op==='restore'?'Restore':'Delete'}</button>
      </div>
    </Dialog>}
  </div>;
}
