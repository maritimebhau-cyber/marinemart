// Run with "node scripts/generate-ports.mjs" to refresh the checked-in directory.
// UNECE UN/LOCODE, 2025-1, via the datasets/un-locode CSV conversion.
// https://unlocode.unece.org/publications/ (UN/CEFACT, CC BY 4.0)
import { writeFile } from 'node:fs/promises';
import Papa from 'papaparse';

const source = 'https://raw.githubusercontent.com/datasets/un-locode/2025-1/data/code-list.csv';
const response = await fetch(source);
if (!response.ok) throw new Error(`Could not download UN/LOCODE (${response.status})`);
const { data, errors } = Papa.parse(await response.text(), { header: true, skipEmptyLines: true });
if (errors.length) throw new Error(errors[0].message);

// Keep familiar seller-facing names and retain the directory spellings for search.
const names = {
  AEJEA: 'Dubai / Jebel Ali',
  BEANR: 'Antwerp',
  DKCPH: 'Copenhagen',
  INBOM: 'Mumbai',
  INCCU: 'Kolkata',
  INCOK: 'Kochi (Cochin)',
  INENR: 'Ennore (Kamarajar)',
  INIXY: 'Kandla (Deendayal)',
  INMAA: 'Chennai',
  INMRM: 'Mormugao',
  INNSA: 'Nhava Sheva (JNPT)',
  INTUT: 'Tuticorin (Thoothukudi)',
  INVTZ: 'Visakhapatnam (Vizag)',
  INVZJ: 'Vizhinjam',
  ITGOA: 'Genoa',
  ITVCE: 'Venice',
};

const ports = new Map();
for (const row of data) {
  // Functions 1 and 8 designate sea and inland water ports, respectively.
  if (row.Function[0] !== '1' && row.Function[7] !== '8') continue;
  if (row.Change === 'X' || row.Status === 'XX' || !row.Location) continue;
  const code = row.Country + row.Location;
  if (!/^[A-Z]{2}[A-Z0-9]{3}$/.test(code) || !row.Name) throw new Error(`Invalid port: ${code}`);
  if (!ports.has(code)) ports.set(code, new Set([names[code] ?? row.Name]));
  ports.get(code).add(row.Name).add(row.NameWoDiacritics || row.Name);
}

const collator = new Intl.Collator('en', { sensitivity: 'base' });
const entries = Array.from(ports, ([code, labels]) => [code, ...labels])
  .sort((a, b) => collator.compare(a[1], b[1]));
if (!entries.length) throw new Error('No port locations in the source');
const output = new URL('../app/sellerdashboard/gstverifyform/ports.json', import.meta.url);
await writeFile(output, `[\n${entries.map((entry) => '  ' + JSON.stringify(entry)).join(',\n')}\n]\n`);
console.log(`Wrote ${entries.length} port locations.`);
