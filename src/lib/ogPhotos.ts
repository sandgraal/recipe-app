import sharp from 'sharp';
import { checkImageResponse, readCapped } from '@/lib/rehostImage';
import { safeFetch } from '@/lib/safeFetch';

/**
 * Photos for the social share cards. next/og cannot decode webp or avif (it
 * draws nothing, without an error), so every photo is converted to JPEG at the
 * exact size of its cell before it is drawn. Server-only (uses sharp).
 */

const PHOTO_TIMEOUT_MS = 6000; // chat apps give up on slow previews

/** Any format sharp reads -> a cover-cropped JPEG data URI. */
export async function toJpegDataUri(input: Buffer, width: number, height: number): Promise<string> {
  const jpeg = await sharp(input)
    .rotate() // apply EXIF orientation
    .resize(width, height, { fit: 'cover' })
    .flatten({ background: '#17120f' })
    .jpeg({ quality: 85 })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
}

export type FetchImage = (url: string) => Promise<Response>;

const defaultFetch: FetchImage = url => safeFetch(url, { timeoutMs: PHOTO_TIMEOUT_MS, accept: 'image/*' });

/** Download a photo. Null on any failure: the card is then drawn without it. */
async function downloadPhoto(url: string, fetchImage: FetchImage): Promise<Buffer | null> {
  try {
    const res = await fetchImage(url);
    const head = checkImageResponse({
      ok: res.ok, contentType: res.headers.get('content-type'), contentLength: res.headers.get('content-length'),
    });
    if (!head.ok) {
      await res.body?.cancel().catch(() => {});
      return null;
    }
    const buf = await readCapped(res.body);
    if (!buf || buf === 'too_large') return null;
    await sharp(buf).metadata(); // rejects bytes that are not an image
    return buf;
  } catch {
    return null;
  }
}

/**
 * The first `max` photos that load, in order. Empty URLs are skipped, and a
 * photo that fails is replaced by the next one in the list.
 */
export async function loadPhotos(
  urls: Array<string | null | undefined>,
  max: number,
  fetchImage: FetchImage = defaultFetch,
): Promise<Buffer[]> {
  const queue = urls.filter((u): u is string => !!u);
  const photos: Buffer[] = [];
  while (photos.length < max && queue.length) {
    const batch = queue.splice(0, max - photos.length);
    const loaded = await Promise.all(batch.map(u => downloadPhoto(u, fetchImage)));
    photos.push(...loaded.filter((b): b is Buffer => !!b));
  }
  return photos;
}
