import React, { useMemo, useRef, useState } from 'react';
import {
  Upload, FileSpreadsheet, FlaskConical, AlertTriangle, Check, Plus, Minus, Copy, Download, PackageOpen,
} from 'lucide-react';
import {
  useTheme, cx, ICON, Button, Chip, Banner, GroupLabel, Divider, Textarea, Modal,
} from '@/ds';
import { useStore, update, uid, nowISO } from '@/store/store.js';
import { openCard } from '@/lib/router.js';
import {
  HARDWARE_IMPORT_COLUMNS, hardwareTemplate, parseHardwareCsv, planHardwareImport, applyHardwareImport, importOf,
} from '@/lib/hardwareImport.js';

/**
 * Hardware import (W21.7) — the dialog on Assets › Hardware, and the line a
 * unit's card shows when it arrived this way.
 *
 * The people import's dialog (src/views/Users.jsx `ImportDialog`) is the
 * pattern: paste or choose a file, read the plan, then press Import. The
 * preview IS `planHardwareImport`'s output and Import applies THAT plan, so
 * what was read is what is written. Nothing is written before the press, and
 * nothing at all when every row has a problem.
 *
 * Kept out of src/views/Assets.jsx so the view gains two small mount points
 * and nothing else.
 */

const HUE = 'cyan';

/* Rows that show every outcome: two good units, then one of each problem.
 * Tags, serials and the note are made up. */
const SAMPLE_ROWS = [
  'asset_tag,model,serial,status,location,assigned_to,purchase_date,purchase_price,notes',
  'EX-LT-9001,Latitude 7440,EXSN-9001,,Chicago HQ,devon.o@northwind.example,2026-07-01,1749.00,',
  'EX-MN-9002,UltraSharp U2723QE 27",EXSN-9002,In Stock,Bolingbrook Warehouse,,7/15/2026,"$579.00","Desk 4, second floor"',
  'NW-LT-0142,MacBook Pro 14" (M3 Pro),EXSN-9003,,,,,,',
  'EX-LT-9004,Surface Laptop 9,EXSN-9004,,,,,,',
  'EX-LT-9005,Latitude 7440,EXSN-9005,,,nobody@northwind.example,,,',
  'EX-LT-9001,Latitude 7440,EXSN-9006,,,,,,',
  'EX-PH-9007,iPhone 15 Pro (256GB),EXSN-9007,,,,2026-02-30,about 1100,',
].join('\n');

const OUTCOME = {
  add:  { label: 'Add',  accent: 'emerald', icon: Plus },
  skip: { label: 'Skip', accent: 'gray',    icon: Minus },
};

function plural(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

function fmtDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/* ==================================================================== *
 * The dialog
 * ==================================================================== */

export function HardwareImportDialog({ onClose }) {
  const { t } = useTheme();
  const assets = useStore(s => s.assets);
  const assetModels = useStore(s => s.assetModels);
  const locations = useStore(s => s.locations);
  const directory = useStore(s => s.directory);
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState(null);
  const [fileProblem, setFileProblem] = useState(null);
  const [copied, setCopied] = useState(null);
  const [failed, setFailed] = useState(null);
  const [done, setDone] = useState(null);
  const picker = useRef(null);

  const parsed = useMemo(() => parseHardwareCsv(text), [text]);
  const plan = useMemo(() => planHardwareImport({ assets, assetModels, locations, directory }, parsed),
    [assets, assetModels, locations, directory, parsed]);
  const willAdd = plan.counts.add;

  const choose = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFileProblem(null);
    const reader = new FileReader();
    reader.onload = () => { setText(String(reader.result || '')); setFileName(file.name); };
    reader.onerror = () => { setFileProblem(`${file.name} could not be read. Nothing was changed.`); };
    reader.readAsText(file);
  };

  /* The template: a download, and a copy for a browser that blocks downloads.
   * "Copied" is only said once the clipboard has taken it. */
  const download = () => {
    const blob = new Blob([`${hardwareTemplate()}\n`], { type: 'text/csv' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = 'hardware-import-template.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  };
  const copy = () => {
    setCopied(null);
    const write = navigator.clipboard?.writeText?.(hardwareTemplate());
    if (!write) { setCopied('failed'); return; }
    write.then(() => setCopied('ok'), () => setCopied('failed'));
  };

  const run = () => {
    if (!willAdd) return;
    const importId = uid('himp');
    let record = null;
    update((s) => {
      /* `plan` is the one on screen. Once it is written the dialog shows the
       * result instead of the button, so it cannot be applied twice. A unit is
       * added to the company the admin is working in, as "New unit" does. */
      const result = applyHardwareImport(s, plan, {
        name: fileName || 'Pasted rows', now: nowISO(), byId: s.currentUser?.id || null,
        importId, orgId: s.settings?.selfOrgId || null, makeId: uid,
      });
      record = result.record;
      return result.state;
    });
    if (!record) { setFailed('Nothing was imported — the save did not happen. Your rows are still here.'); return; }
    setDone(record);
  };

  const openUnit = (id) => { onClose(); openCard('asset', id); };

  return (
    <Modal
      open
      onClose={onClose}
      accent={HUE}
      size="modalXl"
      icon={Upload}
      title="Import hardware"
      subtitle={done
        ? [done.name, fmtDateTime(done.at)].join(' · ')
        : 'Paste rows or choose a CSV file. Nothing is written until you press Import.'}
      bodyClassName="p-0"
      footer={done ? (
        <>
          <span className={cx('text-xs min-w-0 truncate', t.textMuted)}>
            Every unit this import added says so on its card, and names this file.
          </span>
          <Button variant="solid" accent={HUE} icon={Check} onClick={onClose}>Done</Button>
        </>
      ) : (
        <>
          <span className={cx('text-xs min-w-0 truncate', t.textMuted)}>
            {parsed.rows.length
              ? `${plural(plan.counts.add, 'unit')} will be added · ${plural(plan.counts.skip, 'row')} will be skipped`
              : 'No rows yet.'}
          </span>
          <div className="flex gap-2 flex-shrink-0">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="grad" module="assets" icon={Upload} disabled={!willAdd} onClick={run}>
              Import {plural(willAdd, 'unit')}
            </Button>
          </div>
        </>
      )}
    >
      {done ? (
        <ImportResult record={done} assets={assets} onOpen={openUnit} />
      ) : (
        <>
          <section className={cx('px-5 py-4 space-y-3 border-b', t.border)}>
            <p className={cx('text-xs', t.textSecondary)}>
              The first row names the columns:{' '}
              <span className="font-mono">{HARDWARE_IMPORT_COLUMNS.map(c => c.key).join(', ')}</span>. Only{' '}
              <span className="font-mono">asset_tag</span> and <span className="font-mono">model</span> are required.
              A model, a site and a person are matched by name, name and email to what is already here.
              This import only adds units: a tag or serial number that is already here is skipped, never overwritten.
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <input ref={picker} type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" onChange={choose}
                className="sr-only" aria-label="CSV file" tabIndex={-1} />
              <Button variant="soft" accent={HUE} size="sm" icon={FileSpreadsheet} onClick={() => picker.current?.click()}>
                Choose a CSV file
              </Button>
              <Button variant="outline" size="sm" icon={Download} onClick={download}>Download the template</Button>
              <Button variant="outline" size="sm" icon={Copy} onClick={copy}>Copy the template</Button>
              <Button variant="outline" size="sm" icon={FlaskConical}
                onClick={() => { setText(SAMPLE_ROWS); setFileName('sample-hardware.csv'); setFileProblem(null); }}>
                Use sample rows
              </Button>
              {fileName && <Chip accent="amber" icon={FileSpreadsheet} removeLabel={`Remove ${fileName}`}
                onRemove={() => { setFileName(null); setText(''); }}>{fileName}</Chip>}
            </div>
            {copied === 'ok' && <p className={cx('text-xs', t.textSecondary)}>The template is on your clipboard. Paste it into a spreadsheet.</p>}
            {copied === 'failed' && (
              <Banner accent="amber" icon={AlertTriangle}>
                This browser did not let the page copy. Use Download the template instead, or type the headings above into the first row.
              </Banner>
            )}
            {fileProblem && <Banner accent="red" icon={AlertTriangle}>{fileProblem}</Banner>}
            {failed && <Banner accent="red" icon={AlertTriangle}>{failed}</Banner>}
            <Textarea rows={5} accent={HUE} aria-label="Rows to import" value={text} spellCheck={false} wrap="off"
              className="font-mono whitespace-pre"
              placeholder={`${HARDWARE_IMPORT_COLUMNS.map(c => c.key).join(',')}\n…paste rows here`}
              onChange={(e) => { setText(e.target.value); if (fileName) setFileName(null); }} />
            {parsed.error && <Banner accent="red" icon={AlertTriangle}>{parsed.error}</Banner>}
            {parsed.unknown.length > 0 && (
              <p className={cx('text-xs', t.textMuted)}>
                Not imported, because a unit has no field called that: <span className="font-mono">{parsed.unknown.join(', ')}</span>.
              </p>
            )}
          </section>

          <section className="px-5 py-4 space-y-3">
            <div className="flex items-center gap-2 min-w-0">
              <GroupLabel className="flex-shrink-0">What will happen</GroupLabel>
              <Divider className="flex-1 min-w-4" />
              {parsed.rows.length > 0 && (
                <span className="flex items-center gap-1.5 flex-shrink-0">
                  <Chip accent="emerald" icon={Plus}>{plan.counts.add} to add</Chip>
                  <Chip accent="gray" icon={Minus}>{plan.counts.skip} to skip</Chip>
                </span>
              )}
            </div>
            {plan.rows.length === 0 ? (
              <p className={cx('text-sm', t.textMuted)}>
                {text.trim() && !parsed.error
                  ? 'The file names its columns but has no units under them.'
                  : 'Paste rows above, choose a file, or use the sample rows to see every kind of outcome.'}
              </p>
            ) : (
              <PreviewTable plan={plan} assetModels={assetModels} />
            )}
          </section>
        </>
      )}
    </Modal>
  );
}

/** Every row read, what will happen to it, and — for a skipped row — each problem in words. */
function PreviewTable({ plan, assetModels }) {
  const { t } = useTheme();
  const modelOf = (id) => assetModels.find(m => m.id === id);
  return (
    <div className={cx('rounded-lg border overflow-x-auto', t.border)}>
      <table className="w-full text-sm">
        <thead>
          <tr className={cx('text-left text-[11px] font-medium', t.textMuted, t.bgSubtle)}>
            <th scope="col" className="px-3 py-2 w-14 font-medium">Row</th>
            <th scope="col" className="px-3 py-2 w-20 font-medium">Outcome</th>
            <th scope="col" className="px-3 py-2 w-48 font-medium">Unit</th>
            <th scope="col" className="px-3 py-2 font-medium">What happens</th>
          </tr>
        </thead>
        <tbody className={cx('divide-y', t.divide)}>
          {plan.rows.map(row => {
            const meta = OUTCOME[row.verdict];
            const model = row.unit ? modelOf(row.unit.modelId) : null;
            return (
              <tr key={row.line} className="align-top">
                <td className={cx('px-3 py-2 text-xs tabular-nums', t.textMuted)}>row {row.line}</td>
                <td className="px-3 py-2"><Chip accent={meta.accent} icon={meta.icon}>{meta.label}</Chip></td>
                <td className="px-3 py-2 min-w-0">
                  <p className={cx('font-medium truncate', row.verdict === 'skip' ? t.textSecondary : t.text)}>{row.tag || '—'}</p>
                  {model && <p className={cx('text-xs truncate', t.textMuted)}>{model.manufacturer} {model.name}</p>}
                </td>
                <td className="px-3 py-2 space-y-0.5">
                  {row.verdict === 'add' && (
                    <p className={cx('text-xs', t.textSecondary)}>A new unit, marked as imported from this file.</p>
                  )}
                  {row.problems.map((p, i) => (
                    <p key={i} className={cx('text-xs', t.textSecondary)}>
                      <span className="font-mono">{p.column}</span>: {p.text}
                    </p>
                  ))}
                  {row.notes.map(n => <p key={n} className={cx('text-xs', t.textMuted)}>{n}.</p>)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ImportResult({ record, assets, onOpen }) {
  const { t } = useTheme();
  const tagOf = (id) => assets.find(a => a.id === id)?.assetTag || id;
  return (
    <div className="px-5 py-4 space-y-4">
      <Banner accent="emerald" icon={Check} title="Imported">
        {plural(record.createdIds.length, 'unit')} added · {plural(record.skipped.length, 'row')} skipped,
        from {plural(record.rows, 'row')}.
      </Banner>
      <div className="flex items-start gap-2 flex-wrap">
        <span className={cx('flex items-center gap-1.5 text-xs font-medium w-40 flex-shrink-0 pt-1 whitespace-nowrap', t.textMuted)}>
          <PackageOpen size={ICON.sm} className="flex-shrink-0" /> Added
        </span>
        <span className="flex items-center gap-1.5 flex-wrap min-w-0 flex-1">
          {record.createdIds.map(id => (
            <button key={id} type="button" onClick={() => onOpen(id)} title={`Open ${tagOf(id)}`}
              className={cx('text-sm pt-0.5 mr-1.5 underline decoration-dotted underline-offset-2 rounded',
                'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2', t.text)}>
              {tagOf(id)}
            </button>
          ))}
        </span>
      </div>
      {record.skipped.length > 0 && (
        <div className="space-y-1.5">
          <GroupLabel>Skipped, and why</GroupLabel>
          {record.skipped.map(s => (
            <div key={s.row} className={cx('text-xs', t.textSecondary)}>
              <span className={cx('tabular-nums', t.textMuted)}>row {s.row}</span> · {s.tag}
              {s.problems.map((p, i) => <p key={i} className="pl-4">{p}</p>)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ==================================================================== *
 * On the unit card
 * ==================================================================== */

/** "Imported from <file> on <date> by <who>" — the person card's "Bulk-imported from" line, for a unit. */
export function UnitImportLine({ asset }) {
  const { t } = useTheme();
  const imports = useStore(s => s.hardwareImports);
  const directory = useStore(s => s.directory);
  if (asset?.source !== 'import') return null;
  const file = importOf({ hardwareImports: imports }, asset);
  const who = file?.byId ? (directory || []).find(p => p.id === file.byId)?.name : null;
  const fields = Object.keys(asset.fieldSources || {}).length;
  return (
    <div className="flex items-start gap-2">
      <FileSpreadsheet size={ICON.md} className={cx('flex-shrink-0 mt-0.5', t.textMuted)} aria-hidden="true" />
      <p className={cx('text-sm', t.text)}>
        Imported from <strong className="font-mono text-[13px]">{file?.name || 'a file that is no longer on record'}</strong>
        {file && <> on {fmtDate(file.at)}{who ? <> by {who}</> : null}</>}.
        <span className={cx('text-xs ml-1.5', t.textMuted)}>
          {plural(fields, 'value')} came from the file.
        </span>
      </p>
    </div>
  );
}
