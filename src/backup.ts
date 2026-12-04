import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import type { AppState } from './types';

/** What a Kahel backup file looks like on disk. */
type BackupFile = { app: 'kahel'; version: 1; exportedAt: string; data: AppState };

const stamp = () => new Date().toISOString().slice(0, 10); // 2026-12-04

/** Short summary used in confirm messages, e.g. "3 notes · 2 lists · 1 year plan". */
export function describe(d: Partial<AppState>) {
  const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;
  return [
    n(d.notes?.length ?? 0, 'note'),
    n(d.lists?.length ?? 0, 'list'),
    n(d.budget?.txns?.length ?? 0, 'budget entry', 'budget entries'),
    n(d.yearPlans?.length ?? 0, 'year plan'),
  ].join(' · ');
}

/**
 * Save everything to `kahel-backup-YYYY-MM-DD.json` and open the share sheet,
 * so it can go to Google Drive, Files, Messenger, email…
 * Returns false if sharing isn't possible on this device.
 */
export async function exportBackup(state: AppState): Promise<boolean> {
  const body: BackupFile = { app: 'kahel', version: 1, exportedAt: new Date().toISOString(), data: state };
  const json = JSON.stringify(body);
  const name = `kahel-backup-${stamp()}.json`;

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  if (!(await Sharing.isAvailableAsync())) return false;
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  await file.write(json);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save your Kahel backup' });
  return true;
}

export type PickResult =
  | { ok: true; data: Partial<AppState>; exportedAt?: string }
  | { ok: false; reason: 'canceled' | 'invalid' };

/** Let the user pick a backup file and check that it really is Kahel data. Nothing is changed yet. */
export async function pickBackup(): Promise<PickResult> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets[0]) return { ok: false, reason: 'canceled' };
  const asset = res.assets[0];

  let text: string;
  try {
    text = asset.file ? await asset.file.text() : await new File(asset.uri).text();
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  return parseBackup(text);
}

/** Accepts the new backup file format and the older "Export backup" text (plain app data). */
export function parseBackup(text: string): PickResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text.trim());
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (!raw || typeof raw !== 'object') return { ok: false, reason: 'invalid' };
  const wrapped = raw as Partial<BackupFile>;
  const data = (wrapped.app === 'kahel' && wrapped.data ? wrapped.data : raw) as Partial<AppState>;
  const looksRight =
    Array.isArray(data.notes) && Array.isArray(data.lists) && !!data.budget && typeof data.budget === 'object' && Array.isArray(data.budget.txns);
  if (!looksRight) return { ok: false, reason: 'invalid' };
  return { ok: true, data, exportedAt: wrapped.exportedAt };
}
