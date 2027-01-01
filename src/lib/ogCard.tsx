import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { toJpegDataUri } from '@/lib/ogPhotos';

/** The one share-card design (1200×630) behind every opengraph-image route. */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = 'image/jpeg';

const GAP = 6;

/**
 * Photos (none, one full-bleed, or up to four side by side) under a dark scrim,
 * with the brand line, a title and an optional meta line. Side-by-side columns
 * rather than a 2×2 grid keep every photo visible above the text.
 *
 * Encoded as JPEG: a photo card is about 1 MB as PNG, and WhatsApp drops
 * previews over 600 KB.
 */
export async function renderOgCard(
  { title, meta, photos }: { title: string; meta?: string; photos: Buffer[] },
): Promise<Response> {
  const { width, height } = OG_SIZE;
  const n = photos.length;
  const cellWidth = n ? Math.ceil((width - GAP * (n - 1)) / n) : 0;
  const cells = await Promise.all(photos.map(p => toJpegDataUri(p, cellWidth, height).catch(() => null)));
  const titleSize = title.length > 42 ? 54 : title.length > 26 ? 66 : 80;

  const png = new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: '#17120f' }}>
        {cells.map((src, i) => src ? (
          // eslint-disable-next-line @next/next/no-img-element -- drawn by next/og, not a browser
          <img
            key={i}
            src={src}
            alt=""
            width={cellWidth}
            height={height}
            style={{ position: 'absolute', top: 0, left: i * (cellWidth + GAP), width: cellWidth, height }}
          />
        ) : null)}
        {/* Dark scrim so the title is always legible over any photo */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width,
            height,
            display: 'flex',
            backgroundImage:
              'linear-gradient(to top, rgba(23,18,15,0.95) 6%, rgba(23,18,15,0.45) 46%, rgba(23,18,15,0.10) 100%)',
          }}
        />
        {/* Brand accent bar */}
        <div style={{ position: 'absolute', top: 0, left: 0, width, height: 12, display: 'flex', backgroundColor: '#1f8a70' }} />
        <div style={{ position: 'absolute', left: 70, right: 70, bottom: 64, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 27, fontWeight: 600, color: '#f4794f', letterSpacing: 3, marginBottom: 18 }}>
            CREACIONES COLIBRÍ
          </div>
          <div style={{ display: 'flex', fontSize: titleSize, fontWeight: 700, color: '#ffffff', lineHeight: 1.05 }}>
            {title}
          </div>
          {meta ? <div style={{ display: 'flex', fontSize: 29, color: '#e8ddd5', marginTop: 22 }}>{meta}</div> : null}
        </div>
      </div>
    ),
    OG_SIZE,
  );
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 85 }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { 'Content-Type': OG_CONTENT_TYPE, 'Cache-Control': 'public, max-age=0, must-revalidate' },
  });
}
