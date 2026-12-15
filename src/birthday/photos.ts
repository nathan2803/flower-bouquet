/**
 * The photos on the card. Drop your pictures into `public/photos/` as
 * 1.jpg, 2.jpg … 7.jpg (see the README there). Whatever exists is shown; with
 * none, six placeholders keep the layout honest until you add them.
 *
 * Captions live here, not in the link, so edit them next to the pictures.
 * Leave one empty for no caption.
 */
import { useEffect, useState } from 'react';

export const MAX_PHOTOS = 7;
const PLACEHOLDERS = 6;
const EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

/** Caption for photo 1, 2, 3 … (index 0 is photo 1). */
export const CAPTIONS: string[] = ['', '', '', '', '', '', ''];

export type Photo = { n: number; src?: string; caption: string };

const loads = (src: string) =>
  new Promise<boolean>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > 0);
    img.onerror = () => resolve(false);
    img.src = src;
  });

const find = async (n: number): Promise<string | undefined> => {
  for (const ext of EXTENSIONS) {
    const src = `${import.meta.env.BASE_URL}photos/${n}.${ext}`;
    if (await loads(src)) return src;
  }
  return undefined;
};

/** The photos that exist, or null while looking. */
export const usePhotos = (): Photo[] | null => {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  useEffect(() => {
    let stale = false;
    Promise.all(Array.from({ length: MAX_PHOTOS }, (_, i) => find(i + 1))).then((found) => {
      if (stale) return;
      const real = found.flatMap((src, i): Photo[] => (src ? [{ n: i + 1, src, caption: CAPTIONS[i] ?? '' }] : []));
      setPhotos(
        real.length
          ? real
          : Array.from({ length: PLACEHOLDERS }, (_, i): Photo => ({ n: i + 1, caption: CAPTIONS[i] ?? '' })),
      );
    });
    return () => {
      stale = true;
    };
  }, []);
  return photos;
};
