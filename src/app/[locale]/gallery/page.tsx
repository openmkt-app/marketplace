import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Palette } from 'lucide-react';
import { getVerifiedSellers } from '@/lib/server/fetch-mall-sellers';
import { filterArtistSellers, COMMISSION_CATEGORY_ID } from '@/lib/artist-store-utils';
import GalleryGrid from './GalleryGrid';
import { defaultOgImages, defaultTwitterImages } from '@/lib/site-metadata';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'gallery.metadata' });
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: 'https://openmkt.app/gallery',
    },
    openGraph: {
      title: t('title'),
      description: t('ogDescription'),
      type: 'website',
      url: 'https://openmkt.app/gallery',
      siteName: 'Open Market',
      images: defaultOgImages,
    },
    twitter: {
      card: 'summary_large_image',
      title: t('title'),
      description: t('ogDescription'),
      images: defaultTwitterImages,
    },
  };
}

export default async function GalleryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'gallery' });
  const allSellers = await getVerifiedSellers();
  const artists = filterArtistSellers(allSellers);
  const artistCount = artists.length;
  const commissionCount = artists.reduce(
    (acc, s) => acc + (s.listings?.filter(l => l.category === COMMISSION_CATEGORY_ID).length ?? 0),
    0
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="relative bg-slate-900 border-b border-white/10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-rose-700/40 via-slate-900 to-slate-900 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

            <div className="space-y-8">
              <div className="flex items-center gap-3">
                <Palette size={20} className="text-rose-400" />
                <span className="text-rose-400 font-medium tracking-wider text-sm uppercase">{t('heroLabel')}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight">
                {t('heroTitleLine1')} <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-pink-300">
                  {t('heroTitleLine2')}
                </span>
              </h1>

              <p className="text-lg text-slate-300 max-w-xl leading-relaxed">
                {t('heroSubtitle')}
              </p>
            </div>

            <div className="flex flex-wrap lg:justify-end gap-6">
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 min-w-[160px] flex flex-col items-center justify-center text-center shadow-2xl">
                <span className="text-3xl font-bold text-white mb-1">{artistCount}</span>
                <span className="text-xs text-slate-400 font-medium tracking-wide uppercase">{t('artists')}</span>
              </div>
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 min-w-[160px] flex flex-col items-center justify-center text-center shadow-2xl">
                <span className="text-3xl font-bold text-rose-200 mb-1">{commissionCount}</span>
                <span className="text-xs text-slate-400 font-medium tracking-wide uppercase">{t('commissionTypes')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {artists.length === 0 ? (
          <div className="text-center py-16">
            <div className="mx-auto h-20 w-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Palette size={32} className="text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900">{t('noArtistsTitle')}</h3>
          </div>
        ) : (
          <GalleryGrid sellers={artists} />
        )}
      </div>
    </div>
  );
}
