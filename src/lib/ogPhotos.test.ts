import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { loadPhotos, toJpegDataUri } from './ogPhotos';
import { renderOgCard } from './ogCard';

const RED = { r: 220, g: 30, b: 30 };
const solid = (format: 'webp' | 'avif' | 'png' | 'jpeg') =>
  sharp({ create: { width: 64, height: 48, channels: 3, background: RED } }).toFormat(format).toBuffer();

const image = (body: Buffer, type: string) =>
  new Response(new Uint8Array(body), { headers: { 'content-type': type } });

describe('toJpegDataUri', () => {
  it.each(['webp', 'avif', 'png', 'jpeg'] as const)('turns %s into a JPEG of the cell size', async format => {
    const uri = await toJpegDataUri(await solid(format), 300, 630);
    expect(uri.startsWith('data:image/jpeg;base64,')).toBe(true);
    const meta = await sharp(Buffer.from(uri.split(',')[1], 'base64')).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(['jpeg', 300, 630]);
  });
});

describe('loadPhotos', () => {
  it('skips recipes without a photo and replaces failed ones with the next', async () => {
    const webp = await solid('webp');
    const seen: string[] = [];
    const photos = await loadPhotos([null, 'a', '', 'broken', 'html', 'b', 'c', 'd', 'unused'], 4, async url => {
      seen.push(url);
      if (url === 'broken') throw new Error('timeout');
      if (url === 'html') return new Response('<html>', { headers: { 'content-type': 'text/html' } });
      return image(webp, 'image/webp');
    });
    expect(photos).toHaveLength(4);
    expect(seen).toEqual(['a', 'broken', 'html', 'b', 'c', 'd']);
  });

  it('returns nothing when no photo loads', async () => {
    expect(await loadPhotos(['a'], 4, async () => image(Buffer.from('nope'), 'image/webp'))).toEqual([]);
  });
});

describe('renderOgCard', () => {
  it('draws webp photos into every column of a 1200x630 JPEG', async () => {
    const webp = await solid('webp');
    const res = await renderOgCard({ title: 'Cena', meta: '4 recetas', photos: [webp, webp, webp, webp] });
    expect(res.headers.get('content-type')).toBe('image/jpeg');
    const buf = Buffer.from(await res.arrayBuffer());
    const { format, width, height } = await sharp(buf).metadata();
    expect([format, width, height]).toEqual(['jpeg', 1200, 630]);
    for (const left of [100, 400, 700, 1000]) {
      // stats() reads the original input, so crop to a buffer first.
      const patch = await sharp(buf).extract({ left, top: 40, width: 50, height: 50 }).png().toBuffer();
      const { channels } = await sharp(patch).stats();
      expect(channels[0].mean).toBeGreaterThan(150);
    }
  });
});
