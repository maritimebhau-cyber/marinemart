import Papa from 'papaparse';
import type { Row, Section } from './model';
import { recordFields } from './recordColumns';

export function columns(section: Section, saved?: string[]) {
  return [...recordFields(section, saved).filter(field => field.type !== 'file'), { key: 'status', label: 'Status' }];
}

export function buildCsv(section: Section, rows: Row[], saved?: string[]) {
  const headers = columns(section, saved)
    .filter(field => rows.length || section !== 'sellers' || field.key !== 'status');
  return Papa.unparse({
    fields:headers.map(f=>f.label),
    data:rows.map(row=>headers.map(f=>row[f.key]||'')),
  }, {escapeFormulae:true});
}

export function downloadCsv(section: Section, rows: Row[], saved?: string[]) {
  const csv = buildCsv(section, rows, saved);
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  link.download=section+(rows.length?'':'-template')+'.csv';
  link.click();
  window.setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
