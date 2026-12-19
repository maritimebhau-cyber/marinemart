import Papa from 'papaparse';
import { directory, type Row, type Section } from './model';

function columns(section:Section) {
  return [...directory[section].fields.filter(field=>field.type!=='file'), {key:'status',label:'Status'}];
}

export function downloadCsv(section:Section, rows:Row[]) {
  const headers=columns(section);
  const csv=Papa.unparse({
    fields:headers.map(f=>f.label),
    data:rows.map(row=>headers.map(f=>row[f.key]||'')),
  }, {escapeFormulae:true});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  link.download=section+(rows.length?'':'-template')+'.csv';
  link.click();
  window.setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

export async function readCsv(section:Section,file:File) {
  if (file.size>2*1024*1024) throw new Error('Use a CSV smaller than 2 MB.');
  const headers=columns(section);
  const result=Papa.parse<Record<string,string>>(await file.text(),{
    header:true, skipEmptyLines:'greedy',
    transformHeader:heading=>headers.find(f=>f.label.toLowerCase()===heading.trim().toLowerCase())?.key || heading.trim(),
  });
  if(result.errors.length || !result.data.length || result.data.length>1000) throw new Error('Use the CSV template with 1 to 1,000 rows.');
  if('renamedHeaders' in result.meta && result.meta.renamedHeaders && Object.keys(result.meta.renamedHeaders).length) throw new Error('Remove duplicate column headings.');
  const unknown=result.meta.fields?.find(key=>!headers.some(h=>h.key===key));
  if(unknown!==undefined) throw new Error('Unknown column: '+unknown+'. Use the template.');
  const required=directory[section].fields.filter(f=>f.required && f.type!=='file');
  return result.data.map((row,index)=>{
    const missing=required.find(f=>!row[f.key]?.trim());
    if(missing) throw new Error('Row '+(index+2)+' is missing '+missing.label+'.');
    return Object.fromEntries(headers.map(f=>[f.key,(row[f.key]||'').replace(/^'(?=[=+@\-\t\r])/,'')]));
  });
}
