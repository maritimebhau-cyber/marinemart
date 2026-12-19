'use client';

import { useRef } from 'react';
import { Download, Upload } from 'lucide-react';

export default function JsonTransfer({name, value, load, error, busy}: {
  name:string; value:unknown; load:(value:unknown)=>void; error:(message:string)=>void; busy:boolean;
}) {
  const input=useRef<HTMLInputElement>(null);
  return <>
    <input hidden ref={input} type="file" accept=".json" aria-label={'Import '+name} onChange={async e=>{
      const file=e.target.files?.[0];
      e.target.value='';
      if(!file) return;
      try {
        if(file.size>512*1024) throw new Error();
        load(JSON.parse(await file.text()));
      } catch { error('Choose a valid '+name+' JSON export under 512 KB.'); }
    }}/>
    <button type="button" disabled={busy} className="mm-secondary" onClick={()=>input.current?.click()}><Upload size={16}/> Import JSON</button>
    <button type="button" disabled={busy} className="mm-secondary" onClick={()=>{
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
      link.download=name+'.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    }}><Download size={16}/> Export JSON</button>
  </>;
}
