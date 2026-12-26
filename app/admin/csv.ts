import Papa from 'papaparse';
import type { Row, Section } from './model';
import { recordFields } from './sellerColumns';

export function columns(section: Section, sellerColumns?: string[]) {
  return [...recordFields(section, sellerColumns).filter(field => field.type !== 'file'), { key: 'status', label: 'Status' }];
}

export function buildCsv(section: Section, rows: Row[], sellerColumns?: string[]) {
  const headers = columns(section, sellerColumns)
    .filter(field => rows.length || section !== 'sellers' || field.key !== 'status');
  return Papa.unparse({
    fields:headers.map(f=>f.label),
    data:rows.map(row=>headers.map(f=>row[f.key]||'')),
  }, {escapeFormulae:true});
}

export function downloadCsv(section: Section, rows: Row[], sellerColumns?: string[]) {
  const csv = buildCsv(section, rows, sellerColumns);
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  link.download=section+(rows.length?'':'-template')+'.csv';
  link.click();
  window.setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
