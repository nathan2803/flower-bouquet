/**
 * Putting a card's own photos online. Each picture is shrunk in the browser
 * (so phones' 5 MB photos become a few hundred KB) and saved as a .jpg in the
 * `card-photos` storage bucket, under a random folder and a random name; see
 * supabase/migrations/20261215120000_card_photos.sql for what the public key may do.
 */
import { SUPABASE_KEY, SUPABASE_URL, repliesOn } from '../replies/config';
import { MAX_OWN_PHOTOS, cleanPhotoKey } from './card';

const MAX_SIDE = 1400;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';

export const photosOnline = repliesOn;

/** A random name of `n` characters from the safe alphabet (64 of them, so a random byte maps evenly). */
export const randomName = (n: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ALPHABET[b & 63]).join('');

export const photoUrl = (folder: string, name: string) => `${SUPABASE_URL}/storage/v1/object/public/card-photos/${folder}/${name}.jpg`;

/** A card's photo key as its folder and names. */
export const parsePhotoKey = (key: string): { folder: string; names: string[] } => {
  const clean = cleanPhotoKey(key);
  if (!clean) return { folder: '', names: [] };
  const [folder, ...names] = clean.split(':');
  return { folder, names };
};

export const photoKey = (folder: string, names: string[]) => (names.length ? `${folder}:${names.slice(0, MAX_OWN_PHOTOS).join(':')}` : '');

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not shrink the picture'))), 'image/jpeg', quality));

/** A picture as a smaller JPEG, turned upright, at most MAX_SIDE on its long side. */
export const shrink = async (file: File): Promise<Blob> => {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  let blob = await toJpeg(canvas, 0.82);
  if (blob.size > 1_100_000) blob = await toJpeg(canvas, 0.6);
  return blob;
};

export type UploadError = 'unreadable' | 'not-set-up' | 'failed';

/** Saves one picture and returns its name; throws an UploadError. */
export const uploadPhoto = async (folder: string, file: File): Promise<string> => {
  let blob: Blob;
  try {
    blob = await shrink(file);
  } catch {
    throw 'unreadable' satisfies UploadError;
  }
  const name = randomName(8);
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/storage/v1/object/card-photos/${folder}/${name}.jpg`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'image/jpeg', 'x-upsert': 'false' },
      body: blob,
    });
  } catch {
    throw 'failed' satisfies UploadError;
  }
  if (res.ok) return name;
  // No bucket yet (the migration hasn't been run) answers 404 or 400 "Bucket not found"; a missing policy answers 403.
  throw (res.status === 404 || res.status === 400 || res.status === 403 ? 'not-set-up' : 'failed') satisfies UploadError;
};
