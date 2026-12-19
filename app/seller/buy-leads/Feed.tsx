'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Bookmark, MapPin, RefreshCw, Ship } from 'lucide-react';
import type { Contact, LeadPage, SellerProfile } from '../../lib/leadTypes';

async function request(path:string, method='GET', body?:unknown) {
  const res=await fetch('/api/seller/'+path,{method,cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await res.json();
  if(!res.ok) throw new Error(data.error || 'Please try again.');
  return data;
}

const field='w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm';
const primary='rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50';

export default function Feed({categories,search,currentTab,sort}:{categories:{id:string;name:string}[];search:string;currentTab:string;sort:string}) {
  const [profile,setProfile]=useState<SellerProfile|null>();
  const [submitted,setSubmitted]=useState<{id:string;product:string;location:string;category:string}>();
  const [login,setLogin]=useState(false);
  const [edit,setEdit]=useState(false);
  const [register,setRegister]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [data,setData]=useState<LeadPage>();
  const [contacts,setContacts]=useState<Record<string,Contact>>({});
  const [version,refresh]=useState(0);
  const tab=currentTab==='Shortlisted'?'saved':currentTab==='Recent'?'recent':'relevant';
  const [category,setCategory]=useState('');
  const [location,setLocation]=useState('');
  const q=search;
  const [page,setPage]=useState(1);
  const query=new URLSearchParams({tab,category,location,q,order:currentTab==='Recent'&&sort==='asc'?'oldest':'newest',page:String(page)}).toString();

  useEffect(()=>{
    try {
      const id=sessionStorage.getItem('mm-submitted');
      if(id) {
        const receipt=JSON.parse(id);
        if(typeof receipt.product==='string' && typeof receipt.location==='string') setSubmitted(receipt);
        sessionStorage.removeItem('mm-submitted');
      }
    } catch { /* The feed also works without browser storage. */ }
    request('profile').then(r=>setProfile(r.profile)).catch(e=>setError(e.message));
  },[categories]);
  useEffect(()=>{
    if(!profile || edit) return;
    let active=true;
    const timer=setTimeout(()=>request('leads?'+query).then(result=>{
      if(active){setData(result);setError('');}
    }).catch(e=>{if(active){setData(undefined);setError(e.message);}}),180);
    return ()=>{active=false;clearTimeout(timer)};
  },[profile,edit,version,query]);
  useEffect(()=>{
    if(!profile || edit) return;
    const update=()=>{if(!document.hidden) refresh(n=>n+1)};
    const timer=window.setInterval(update,10000);
    window.addEventListener('focus',update);
    return ()=>{window.clearInterval(timer);window.removeEventListener('focus',update)};
  },[profile,edit]);

  useEffect(()=>setPage(1),[search,currentTab,sort]);
  function reset(){
    setPage(1);setLocation('');setCategory('');setContacts({});setData(undefined);
  }
  async function run(action:()=>Promise<void>){
    setBusy(true);setError('');
    try{await action()}catch(e){setError(e instanceof Error?e.message:'Please try again.')}finally{setBusy(false)}
  }
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const selected=form.getAll('categories');
    if((edit||register)&&!selected.length){setError('Choose at least one marine category.');return}
    void run(async()=>{
      const result=await request('profile',edit?'PATCH':'POST',{...Object.fromEntries(form),categories:selected,action:register?'register':'login'});
      reset();setProfile(result.profile);setLogin(false);setEdit(false);setRegister(false);
    });
  }
  return <div className="text-slate-800">
    <div className="mx-auto">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        {!profile && <button className="text-sm font-semibold text-teal-700" onClick={()=>setLogin(!login)}>{login?'Back to Buy Leads':'Seller sign in'}</button>}
        {profile && <div className="flex gap-4 text-sm font-semibold text-teal-700">
          <button onClick={()=>{setEdit(!edit);setError('')}}>{edit?'Back to leads':'Edit seller profile'}</button>
          <button disabled={busy} onClick={()=>run(async()=>{await request('profile','DELETE');reset();setProfile(null);setEdit(false)})}>Sign out</button>
        </div>}
      </div>
      {submitted && <div role="status" className="mb-5 rounded-xl bg-teal-50 p-5 text-teal-900">
        <strong>Enquiry submitted.</strong> Sellers registered under {categories.find(c=>c.id===submitted.category)?.name || 'your category'} can now view your requirement.
        <a href="/#get-quotes" className="ml-2 font-semibold underline">Post another requirement</a>
      </div>}
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
      {profile===undefined ? (!error && 'Loading…') : !profile && !login ?
        <article className="rounded-xl border bg-white p-6 shadow-sm">
          {submitted && currentTab !== 'Shortlisted' && (submitted.product+' '+submitted.location).toLowerCase().includes(search.toLowerCase()) ? <>
            <p className="text-sm font-semibold text-teal-700">{categories.find(c=>c.id===submitted.category)?.name}</p>
            <h2 className="my-2 text-xl font-bold text-indigo-950">{submitted.product}</h2>
            <p>{submitted.location}</p>
          </> : <p>Sign in to see enquiries matched to your registered categories.</p>}
        </article> : !profile || edit ?
        <form onSubmit={submit} className="mx-auto max-w-xl space-y-4 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-indigo-900">{edit?'Seller profile':register?'Create a seller profile':'Seller sign in'}</h2>
          {(edit||register)&&<label className="block text-sm">Business name<input className={field} name="company" defaultValue={profile?.company} required minLength={2} maxLength={100}/></label>}
          <label className="block text-sm">Email<input className={field} name="email" type="email" autoComplete="username" defaultValue={profile?.email} readOnly={edit} required/></label>
          {!edit&&<label className="block text-sm">Password<input className={field} type="password" name="password" autoComplete={register?'new-password':'current-password'} required minLength={10} maxLength={72} placeholder="At least 10 characters"/></label>}
          {(edit||register)&&<fieldset><legend className="mb-2 font-semibold">Marine categories</legend>
            <div className="max-h-60 overflow-auto rounded-lg border p-2">{categories.map(c=><label key={c.id} className="flex items-center gap-3 p-2 text-sm hover:bg-teal-50">
              <input type="checkbox" className="accent-teal-700" name="categories" value={c.id} defaultChecked={profile?.categories.includes(c.id)}/>{c.name}</label>)}</div>
          </fieldset>}
          <button className={primary+' w-full'} disabled={busy}>{edit?'Save categories':register?'Create profile':'Sign in'}</button>
          {!edit&&<button type="button" className="w-full text-sm font-semibold text-teal-700" onClick={()=>{setRegister(!register);setError('')}}>{register?'Already registered? Sign in':'New seller? Create a profile'}</button>}
        </form> :
        <>
          <section className="mb-5 rounded-xl border bg-white shadow-sm">
            <div className="flex items-center border-b px-3">
              <button className="ml-auto p-2 text-indigo-900" aria-label="Refresh leads" onClick={()=>refresh(n=>n+1)}><RefreshCw size={18}/></button>
            </div>
            <div className="grid gap-3 p-4 md:grid-cols-2">

              <select className={field} aria-label="Category" value={category} onChange={e=>{setCategory(e.target.value);setPage(1)}}><option value="">All my categories</option>
                {categories.filter(c=>profile.categories.includes(c.id)).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
              <select className={field} aria-label="Location" value={location} onChange={e=>{setLocation(e.target.value);setPage(1)}}><option value="">All locations</option>
                {data?.locations.map(l=><option key={l}>{l}</option>)}</select>
            </div>
          </section>
          {!data ? !error && 'Loading leads…' : !data.leads.length ?
            <div className="rounded-xl border bg-white p-10 text-center"><Ship className="mx-auto mb-3 text-teal-700"/><h2 className="font-semibold">No matching enquiries yet</h2>
              <button className="mt-3 text-sm text-teal-700" onClick={data.matched?reset:()=>setEdit(true)}>{data.matched?'Clear filters':'Review your categories'}</button></div> :
            data.leads.map(lead=><article key={lead.id} className="mb-4 rounded-xl border bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-sm font-semibold text-teal-700">{categories.find(c=>c.id===lead.categoryId)?.name}</p>
                  <h2 className="my-2 break-words text-xl font-bold text-indigo-950">{lead.product}</h2></div>
                <button disabled={busy} aria-label="Save lead" aria-pressed={lead.saved} className="text-teal-700" onClick={()=>run(async()=>{
                  await request('leads','POST',{id:lead.id,action:lead.saved?'unsave':'save'});
                  if(tab==='saved'&&data.leads.length===1&&page>1)setPage(page-1);
                  refresh(n=>n+1);
                })}><Bookmark fill={lead.saved?'currentColor':'none'}/></button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600"><MapPin size={16}/>{lead.location||'Location unspecified'} · {new Date(lead.created).toLocaleString('en-IN')}</p>
                {contacts[lead.id]?<div className="flex flex-wrap gap-3 break-all font-semibold text-teal-700">
                  {contacts[lead.id].email&&<a href={'mailto:'+contacts[lead.id].email}>{contacts[lead.id].email}</a>}
                  {contacts[lead.id].phone&&<a href={'tel:'+contacts[lead.id].phone}>{contacts[lead.id].phone}</a>}</div>:
                  <button disabled={busy} className={primary} onClick={()=>run(async()=>{
                    const contact=await request('leads','POST',{id:lead.id,action:'contact'});
                    setContacts(prev=>({...prev,[lead.id]:contact}));
                  })}>Contact buyer</button>}
              </div>
            </article>)}
          {data && data.total>12 && <div className="flex justify-between"><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>Page {page} of {Math.ceil(data.total/12)}<button disabled={page*12>=data.total} onClick={()=>setPage(page+1)}>Next</button></div>}
        </>}
    </div>
  </div>
}
