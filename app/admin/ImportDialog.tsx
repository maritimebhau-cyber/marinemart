'use client';

import { useState } from 'react';
import { downloadCsv } from './csv';
import { importColumns, mapRows, matchColumns, readImportFile, type ImportTable } from './importFile';
import { directory, isTeam, type Section } from './model';
import { customFields, isCustomKey, mergeSellerColumns } from './sellerColumns';
import { Dialog, Warning } from './ui';
import { useWorkspace } from './workspace';

export default function ImportDialog({ section, close }: { section: Section; close: (count?: number) => void }) {
  const { busy, update, data } = useWorkspace();
  const [table, setTable] = useState<ImportTable & { matches: string[] }>();
  const [mapping, setMapping] = useState<string[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const config = directory[section];
  const saved = section === 'sellers' ? data.sellerColumns ?? [] : [];
  const fields = importColumns(section, mergeSellerColumns(saved, table?.matches ?? []));
  const newKeys = new Set(table?.matches.filter(key => isCustomKey(key) && !saved.includes(key)));
  const newLabels = customFields(mapping.filter(key => newKeys.has(key))).map(field => field.label);
  const rows = table ? mapRows(table.rows, mapping) : [];
  const skipped = table?.headings.filter((_, index) => !mapping[index]) ?? [];

  async function choose(file?: File) {
    setError('');
    setTable(undefined);
    if (!file) return;
    setReading(true);
    try {
      const sheet = await readImportFile(file);
      const matches = matchColumns(section, sheet.headings, saved);
      setMapping(matches);
      setReviewing(!matches.some(key => key && key !== 'status'));
      setTable({ ...sheet, matches });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not read the file.');
    } finally {
      setReading(false);
    }
  }

  async function save() {
    try {
      await update({ op: 'import', section, rows, columns: section === 'sellers' ? mapping.filter(Boolean) : undefined });
      close(rows.length);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Import failed.');
    }
  }

  return <Dialog title={'Import ' + config.title} close={() => { if (!busy) close(); }}>
    <div className="space-y-4 p-5 text-sm">
      <p>Choose Excel, OpenDocument, CSV, delimited text or a JSON array. Each row creates a new record.
        {section === 'sellers' && ' New headings on the first sheet become seller columns automatically.'}</p>
      <label className="mm-field">File (up to 2 MB and 1,000 rows)
        <input type="file" disabled={busy || reading} onChange={event => choose(event.target.files?.[0])} />
      </label>
      {reading && <p role="status">Reading file…</p>}
      {table && <div className="space-y-2 rounded-lg border border-slate-200 p-3">
        {newLabels.length > 0 && <p role="status" className="break-words text-slate-700">
          Adding {newLabels.length === 1 ? 'a column for ' : 'columns for '}{newLabels.slice(0, 5).join(', ')}
          {newLabels.length > 5 && ' and ' + (newLabels.length - 5) + ' more'}.
        </p>}
        <details open={reviewing} onToggle={event => setReviewing(event.currentTarget.open)}>
          <summary className="cursor-pointer font-semibold text-teal-700">
            Review columns ({mapping.length - skipped.length} of {mapping.length} selected)
          </summary>
          {reviewing && <div className="mt-2 max-h-60 space-y-2 overflow-y-auto pr-2">
            {table.headings.map((heading, index) => <label key={index} className="grid gap-1 sm:grid-cols-2 sm:items-center sm:gap-2">
              <span className="break-words">{heading || 'Column ' + (index + 1)}</span>
              <select className="mm-input" disabled={busy} value={mapping[index]} onChange={event => {
                const key = event.target.value;
                setMapping(mapping.map((current, i) => i === index ? key : current === key ? '' : current));
                setError('');
              }}>
                <option value="">Skip column</option>
                {fields.map(field => <option key={field.key} value={field.key}>
                  {field.label}{newKeys.has(field.key) ? ' (new column)' : ''}
                </option>)}
              </select>
            </label>)}
          </div>}
        </details>
        {skipped.length > 0 && <p className="break-words text-slate-600">
          Skipping {skipped.slice(0, 5).map(name => name || 'untitled column').join(', ')}
          {skipped.length > 5 && ' and ' + (skipped.length - 5) + ' more'}.
        </p>}
        {!rows.length ? <p role="status">Match a column with data to continue.</p> :
          rows.length < table.rows.length && <p>Skipping {table.rows.length - rows.length} rows with no matched data.</p>}
      </div>}
      {section === 'sellers' ? <p>You can use any business type. Sellers start as Pending. Review their details and attach the required documents before activation.</p> :
        isTeam(section) ? <p>Staff start as Inactive. Set a password and activate each account in Edit.</p> :
          <p>Available statuses include {config.statuses.join(', ')}.</p>}
      <Warning message={error} />
      <div className="sticky bottom-0 -mx-5 -mb-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3">
        <button className="font-semibold text-teal-700" onClick={() => downloadCsv(section, [], saved)}>Download CSV template (optional)</button>
        <button className="mm-primary" disabled={!rows.length || busy} onClick={save}>
          {rows.length ? 'Import ' + rows.length + (rows.length === 1 ? ' record' : ' records') : 'Import records'}
        </button>
      </div>
    </div>
  </Dialog>;
}
