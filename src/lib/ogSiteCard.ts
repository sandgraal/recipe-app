import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { t, type Locale } from '@/lib/i18n';
import { renderOgCard } from '@/lib/ogCard';

/** The branded card shared by the home page and the meals list. */
export async function renderSiteCard(lang: string): Promise<Response> {
  const locale: Locale = lang === 'es' ? 'es' : 'en';
  const photo = await readFile(join(process.cwd(), 'src/assets/og-home.jpg'));
  return renderOgCard({ title: t(locale, 'og_site_title'), meta: t(locale, 'og_site_tagline'), photos: [photo] });
}
