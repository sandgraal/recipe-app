import { getMealBySlug } from '@/lib/recipes';
import { t, type Locale } from '@/lib/i18n';
import { renderOgCard } from '@/lib/ogCard';
import { loadPhotos } from '@/lib/ogPhotos';
import { SITE_NAME } from '@/lib/site';

// Per-meal share card: up to four recipe photos, the meal title and the recipe count.
export const runtime = 'nodejs';
export const alt = `Meal — ${SITE_NAME}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';

export default async function OgImage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const locale: Locale = lang === 'es' ? 'es' : 'en';
  const meal = await getMealBySlug(slug).catch(() => null);
  if (!meal) return renderOgCard({ title: SITE_NAME, photos: [] });

  const n = meal.recipes.length;
  return renderOgCard({
    title: locale === 'es' ? meal.title_es || meal.title : meal.title,
    meta: t(locale, n === 1 ? 'browse_count_one' : 'meal_n_recipes', { n }),
    photos: await loadPhotos(meal.recipes.map(r => r.image_url), 4),
  });
}
