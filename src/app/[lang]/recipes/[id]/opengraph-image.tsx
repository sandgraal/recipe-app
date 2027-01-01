import { getRecipeById } from '@/lib/recipes';
import { recipeTitle, localizeCuisine, formatTime, type Locale } from '@/lib/i18n';
import { renderOgCard } from '@/lib/ogCard';
import { loadPhotos } from '@/lib/ogPhotos';
import { SITE_NAME } from '@/lib/site';

// Per-recipe social share card (1200×630). Using the file convention means Next
// emits og:image + og:image:width/height + og:image:alt + twitter:image
// automatically, which the previous bare `images: [url]` metadata did not — the
// missing dimensions were why iMessage/Slack often rendered a bare link.
export const runtime = 'nodejs';
export const alt = `Recipe — ${SITE_NAME}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';

export default async function OgImage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params;
  const locale = lang as Locale;
  const recipe = await getRecipeById(id).catch(() => null);
  if (!recipe) return renderOgCard({ title: SITE_NAME, photos: [] });

  const bits: string[] = [];
  if (recipe.cuisine) bits.push(localizeCuisine(recipe.cuisine, locale));
  if (recipe.total_time) bits.push(formatTime(recipe.total_time, locale));
  if (recipe.servings) bits.push(`${recipe.servings} ${locale === 'es' ? 'porciones' : 'servings'}`);

  return renderOgCard({
    title: recipeTitle(recipe, locale),
    meta: bits.join('   ·   '),
    photos: await loadPhotos([recipe.image_url], 1),
  });
}
