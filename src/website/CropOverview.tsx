import { useState } from 'react';
import type { Crop, PesticideLog, WorkLog } from '../types';
import type { Language } from './crops';

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function csvCell(value: string | number) {
  const text = String(value);
  const sanitized = typeof value === 'string' && /^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + sanitized.replaceAll('"', '""') + '"';
}

export default function CropOverview({ crops, logs, sprays, language }: {
  crops: Crop[];
  logs: WorkLog[];
  sprays: PesticideLog[];
  language: Language;
}) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const t = (en: string, ml: string) => language === 'ml' ? ml : en;
  const date = new Date();
  const today = dateKey(date);
  date.setDate(date.getDate() + 7);
  const through = dateKey(date);
  const names = new Map(crops.map(crop => [crop.id, crop.name]));
  const harvests = crops.filter(crop =>
    crop.stage !== 'Archived' && crop.stage !== 'Harvested' &&
    crop.expectedHarvestDate >= today && crop.expectedHarvestDate <= through
  ).sort((a, b) => a.expectedHarvestDate.localeCompare(b.expectedHarvestDate));
  const withholding = sprays.flatMap(spray => {
    const until = new Date(`${spray.date.slice(0, 10)}T12:00:00`);
    if (!spray.withholdingDays || Number.isNaN(until.getTime())) return [];
    until.setDate(until.getDate() + spray.withholdingDays);
    const end = dateKey(until);
    const fields = spray.cropIds.flatMap(id => names.has(id) ? [names.get(id)!] : []);
    return spray.date.slice(0, 10) <= today && end > today && fields.length ? [{ id: spray.id, end, fields }] : [];
  });
  const filtered = logs.filter(log => (!from || log.date.slice(0, 10) >= from) && (!to || log.date.slice(0, 10) <= to));

  function download() {
    const rows: (string | number)[][] = [[
      t('Date', 'തീയതി'), t('Crop', 'വിള'), t('Activity', 'പ്രവർത്തനം'),
      t('Expense (INR)', 'ചെലവ് (രൂപ)'), t('Income (INR)', 'വരുമാനം (രൂപ)'), t('Notes', 'കുറിപ്പുകൾ'),
    ]];
    for (const log of filtered) {
      const expense = (log.laborCost || 0) + (log.materialCost || 0) + (log.equipmentCost || 0) + (log.processingCharge || 0);
      rows.push([log.date, names.get(log.cropId) ?? '', log.activityType, Number(expense.toFixed(2)), log.income || 0, log.notes]);
    }
    const uri = URL.createObjectURL(new Blob(['\ufeff', rows.map(row => row.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = uri;
    link.download = 'greentracker-crop-activities.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(uri), 1000);
  }

  return (
    <div className="farm-overview">
      <details>
        <summary>{t('Today', 'ഇന്ന്')} <small>· {t('Harvest and spray records', 'വിളവെടുപ്പും സ്പ്രേ രേഖകളും')}</small></summary>
        <p>{t('Expected harvests in the next seven days', 'അടുത്ത ഏഴ് ദിവസത്തെ പ്രതീക്ഷിക്കുന്ന വിളവെടുപ്പ്')}</p>
        {harvests.length ? <ul>{harvests.map(crop => <li key={crop.id}>{crop.name} · {crop.expectedHarvestDate}</li>)}</ul> : <p>{t('No expected harvests recorded.', 'വിളവെടുപ്പ് തീയതികൾ രേഖപ്പെടുത്തിയിട്ടില്ല.')}</p>}
        {withholding.length > 0 && <><p>{t('Recorded withholding end dates', 'രേഖപ്പെടുത്തിയ വിളവെടുപ്പ് നിയന്ത്രണ തീയതികൾ')}</p><ul>{withholding.map(row => <li key={row.id}>{row.fields.join(', ')} · {row.end}</li>)}</ul></>}
      </details>
      <details>
        <summary>{t('Export crop activity CSV', 'വിള പ്രവർത്തനങ്ങളുടെ CSV ഡൗൺലോഡ്')}</summary>
        <div className="farm-report-fields">
          <label>{t('From', 'മുതൽ')} <input type="date" value={from} max={to || undefined} onChange={event => setFrom(event.target.value)} /></label>
          <label>{t('To', 'വരെ')} <input type="date" value={to} min={from || undefined} onChange={event => setTo(event.target.value)} /></label>
          <button type="button" className="farm-button" disabled={!filtered.length || Boolean(from && to && from > to)} onClick={download}>{t('Download CSV', 'CSV ഡൗൺലോഡ്')}</button>
        </div>
      </details>
    </div>
  );
}
