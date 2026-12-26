import Papa from 'papaparse';
import type { WorkSheet } from 'xlsx';
import { columns } from './csv';
import { isTeam, type Section } from './model';
import { columnProperty, customKey, customFields, normalizeHeading } from './recordColumns';

export type ImportTable = { headings: string[]; rows: string[][] };
const maxRows = 1000;
const tooManyRows = 'Choose a file with up to 1,000 data rows.';

async function spreadsheet(bytes: Uint8Array) {
  const { read, utils } = await import('xlsx');
  let sheet: WorkSheet;
  try {
    const book = read(bytes, {
      sheets: 0, sheetRows: maxRows + 2, cellFormula: false, cellHTML: false, dateNF: 'yyyy-mm-dd',
    });
    sheet = book.Sheets[book.SheetNames[0]];
  } catch {
    throw new Error('Could not read the first sheet. Choose an unprotected spreadsheet.');
  }
  if (!sheet) throw new Error('Choose a workbook with a worksheet.');
  if (sheet['!fullref']) throw new Error(tooManyRows);
  return utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, blankrows: false });
}

function jsonTable(text: string) {
  let records: Record<string, unknown>[];
  try {
    records = JSON.parse(text);
  } catch {
    throw new Error('Could not read the JSON file.');
  }
  if (!Array.isArray(records) || records.some(item => !item || typeof item !== 'object' || Array.isArray(item))) {
    throw new Error('Choose a JSON array of records.');
  }
  if (records.length > maxRows) throw new Error(tooManyRows);
  const positions = new Map<string, number>();
  const rows = records.map(record => {
    const row: string[] = [];
    for (const [key, value] of Object.entries(record)) {
      if (value == null || typeof value === 'object') continue;
      const index = positions.get(key) ?? positions.size;
      positions.set(key, index);
      row[index] = String(value);
    }
    return row;
  });
  return [Array.from(positions.keys()), ...rows];
}

async function readTable(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  // Identify zipped workbooks and legacy Excel files even without a file extension.
  if ((bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0)) {
    return spreadsheet(bytes);
  }
  const encoding = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' :
    bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8';
  const text = new TextDecoder(encoding).decode(bytes);
  if (text.includes('\0') || text.startsWith('%PDF-')) throw new Error('Choose a file with rows and columns.');
  if (/^\s*\[/.test(text)) return jsonTable(text);
  // Keep column positions so duplicate and blank headings can be mapped independently.
  const result = Papa.parse<string[]>(text, { skipEmptyLines: 'greedy', preview: maxRows + 2 });
  if (result.errors.some(error => error.type !== 'Delimiter')) throw new Error('Check the quotation marks in the file.');
  return result.data;
}

export async function readImportFile(file: File): Promise<ImportTable> {
  if (file.size > 2 * 1024 * 1024) throw new Error('Choose a file up to 2 MB.');
  const [headings, ...rows] = await readTable(file);
  if (!rows.length) throw new Error('Include a heading row and at least one data row.');
  if (rows.length > maxRows) throw new Error(tooManyRows);
  const width = Math.max(headings.length, ...rows.map(row => row.length));
  const labels = Array.from({ length: width }, (_, index) =>
    headings[index]?.trim().replace(/^'(?=[=+@\-])/, '') ||
    (rows.some(row => row[index]?.trim()) ? 'Column ' + (index + 1) : ''));
  return { headings: labels, rows };
}

const aliases: Record<string, string[]> = {
  name: ['Full name', 'Buyer name', 'Customer name', 'Company', 'Business name', 'Seller name'],
  email: ['Email ID', 'Mail'],
  phone: ['Mobile', 'Mobile number', 'Mobile no', 'Phone no', 'Contact number', 'Contact no', 'Telephone'],
  gstin: ['GST', 'GST number', 'GST no'],
  pincode: ['Zip', 'Zip code'],
  reference: ['Order no', 'Order ID'],
};

export function importColumns(section: Section, saved?: string[]) {
  return columns(section, saved).filter(field => field.key !== 'status' || (section !== 'sellers' && !isTeam(section)));
}

export function matchColumns(section: Section, headings: string[], saved: string[] = []) {
  const names = headings.map(normalizeHeading);
  const mapping = headings.map(() => '');
  for (const field of importColumns(section)) {
    for (const label of [field.label, field.key, ...(aliases[field.key] ?? [])]) {
      const index = names.indexOf(normalizeHeading(label));
      if (index >= 0 && !mapping[index]) {
        mapping[index] = field.key;
        break;
      }
    }
  }
  if (columnProperty(section)) {
    const existing = new Map(customFields(saved)
      .map(field => [normalizeHeading(field.label), field.key]));
    const used = new Set(names.filter((_, index) => mapping[index]));
    // A repeated heading gets its own field, including when the first copy matched a built-in field.
    const counts = new Map<string, number>();
    for (const [index, heading] of headings.entries()) {
      if (mapping[index] || !customKey(section, heading)) continue;
      const name = names[index];
      let label = heading;
      let count = counts.get(name) ?? 1;
      while (used.has(normalizeHeading(label))) label = heading + ' (' + (++count) + ')';
      counts.set(name, count);
      const normalized = normalizeHeading(label);
      mapping[index] = existing.get(normalized) ?? customKey(section, label);
      used.add(normalized);
    }
  }
  return mapping;
}

export function mapRows(rows: string[][], mapping: string[]) {
  const mapped = mapping.map((key, index) => ({ key, index })).filter(column => column.key);
  const records: Record<string, string>[] = [];
  for (const row of rows) {
    const record: Record<string, string> = {};
    for (const { key, index } of mapped) {
      const value = row[index]?.trim();
      if (value) record[key] = value.replace(/^'(?=[=+@\-\t\r])/, '');
    }
    if (Object.keys(record).some(key => key !== 'status')) records.push(record);
  }
  return records;
}
