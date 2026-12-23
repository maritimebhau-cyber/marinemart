import Papa from 'papaparse';
import { directory, type Row, type Section } from './model';

export function columns(section:Section) {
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
