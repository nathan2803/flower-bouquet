/**
 * The photos on the card. Drop your pictures into `src/birthday/photos/`
 * (any file names; .jpg, .jpeg, .png or .webp) and they are picked up when the
 * site is built: they appear in the card, in the maker's preview and in every
 * card made on the site. They are shown in file-name order, up to seven. With
 * none, six placeholders keep the layout honest.
 *
 * Captions live here, not in the link, in the same order as the files.
 * Leave one empty for no caption.
 */
import { useMemo } from 'react';
import { parsePhotoKey, photoUrl } from './upload';

export const MAX_PHOTOS = 7;
const PLACEHOLDERS = 6;

/** Caption for photo 1, 2, 3 … (index 0 is the first file). */
export const CAPTIONS: string[] = ['', '', '', '', '', '', ''];

export type Photo = { n: number; src?: string; caption: string };

const files = import.meta.glob<string>('./photos/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const found = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
  .slice(0, MAX_PHOTOS)
  .map(([, src], i): Photo => ({ n: i + 1, src, caption: CAPTIONS[i] ?? '' }));

const PHOTOS: Photo[] = found.length
  ? found
  : Array.from({ length: PLACEHOLDERS }, (_, i): Photo => ({ n: i + 1, caption: CAPTIONS[i] ?? '' }));

/** How many real pictures there are (0 while the placeholders are showing). */
export const REAL_PHOTOS = found.length;

/** The photos in a card: its own, if it has some, else the site's. (A hook, and nullable, so callers needn't change.) */
export const usePhotos = (own = ''): Photo[] | null => {
  const { folder, names } = parsePhotoKey(own);
  return useMemo(
    () => (names.length ? names.map((name, i): Photo => ({ n: i + 1, src: photoUrl(folder, name), caption: '' })) : PHOTOS),
    // the key is the whole input
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [own],
  );
};
