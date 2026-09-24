import Papa from 'papaparse';
import type { Scholar } from './domain';
export type ImportTable = { headers: string[]; rows: string[][] };
export async function readTable(file: File): Promise<ImportTable> {
  if (file.size > 5 * 1024 * 1024) throw new Error('Dosya en fazla 5 MB olabilir.');
  let rows: string[][];
  if (/\.csv$/i.test(file.name)) {
    const result = Papa.parse<string[]>(await file.text(), { skipEmptyLines: 'greedy' });
    if (result.errors.length) throw new Error(`CSV okunamadı: ${result.errors[0].message}`);
    rows = result.data;
  } else if (/\.xlsx$/i.test(file.name)) {
    const XLSX = await import('xlsx');
    const workbook = XLSX.read(await file.arrayBuffer(), {
      type: 'array',
      sheetRows: 10002,
      cellFormula: false,
      cellHTML: false,
    });
    if (!workbook.SheetNames.length) throw new Error('Çalışma sayfası bulunamadı.');
    rows = XLSX.utils.sheet_to_json<string[]>(workbook.Sheets[workbook.SheetNames[0]], {
      header: 1,
      defval: '',
      raw: false,
      blankrows: false,
    });
  } else throw new Error('Yalnızca .xlsx veya .csv dosyası seçin.');
  if (rows.length < 2) throw new Error('Başlık satırı ve en az bir kayıt gerekli.');
  if (rows.length > 10001) throw new Error('Bir dosyada en fazla 10.000 kayıt yükleyin.');
  return {
    headers: rows[0].map((v, i) => String(v).trim() || `Sütun ${i + 1}`),
    rows: rows.slice(1).map((r) => r.map((v) => String(v).trim())),
  };
}
export async function scholarId(code: string): Promise<string> {
  const bytes = new TextEncoder().encode(code.trim().toLocaleLowerCase('tr-TR'));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');
}
export type ImportPreview = {
  valid: Scholar[];
  errors: { row: number; message: string }[];
  duplicates: number;
  total: number;
};
export async function previewImport(
  table: ImportTable,
  codeColumn: number,
  nameColumn: number,
  existing: Scholar[],
): Promise<ImportPreview> {
  if (codeColumn < 0 || nameColumn < 0 || codeColumn === nameColumn)
    throw new Error('Bursiyer numarası ve ad soyad için farklı sütunlar seçin.');
  const seen = new Set(existing.map((s) => s.code.toLocaleLowerCase('tr-TR')));
  const result: ImportPreview = { valid: [], errors: [], duplicates: 0, total: table.rows.length };
  for (let start = 0; start < table.rows.length; start += 100) {
    for (const [offset, row] of table.rows.slice(start, start + 100).entries()) {
      const code = row[codeColumn]?.trim(),
        name = row[nameColumn]?.trim();
      if (!code || !name || code.length > 80 || name.length > 160) {
        result.errors.push({
          row: start + offset + 2,
          message: 'Numara (en fazla 80) ve ad soyad (en fazla 160 karakter) zorunlu.',
        });
        continue;
      }
      const key = code.toLocaleLowerCase('tr-TR');
      if (seen.has(key)) {
        result.duplicates++;
        continue;
      }
      seen.add(key);
      result.valid.push({ id: await scholarId(code), code, name });
    }
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return result;
}
