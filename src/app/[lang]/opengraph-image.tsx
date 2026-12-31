import { renderSiteCard } from '@/lib/ogSiteCard';
import { SITE_NAME } from '@/lib/site';

// Branded share card; the same image on the home page and the meals list.
export const runtime = 'nodejs';
export const alt = SITE_NAME;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';

export default async function OgImage({ params }: { params: Promise<{ lang: string }> }) {
  return renderSiteCard((await params).lang);
}
