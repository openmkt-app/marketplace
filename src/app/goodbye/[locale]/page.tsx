import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Heart } from 'lucide-react';
import { routing } from '@/i18n/routing';
import { defaultOgImages, defaultTwitterImages } from '@/lib/site-metadata';

// Reached through src/proxy.ts: /goodbye until the closing date, every URL
// after it. It reads nothing from the network, so it keeps working once the
// index and the bot are switched off.

type Props = { params: Promise<{ locale: string }> };

// By DID, not by handle: the handle is openmkt.app, which goes with the domain.
const BLUESKY_URL = 'https://bsky.app/profile/did:plc:ma37sd3y64o4j7pl57mwn7lb';
const GITHUB_URL = 'https://github.com/openmkt-app/marketplace';

const LANGUAGES = [
  { locale: 'en', href: '/goodbye', label: 'English' },
  { locale: 'es', href: '/es/goodbye', label: 'Español' },
  { locale: 'pt', href: '/pt/goodbye', label: 'Português' },
];

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'goodbye' });
  const title = t('metaTitle');
  const description = t('metaDescription');
  return {
    title,
    description,
    robots: { index: false },
    openGraph: { title, description, type: 'website', siteName: 'Open Market', images: defaultOgImages },
    twitter: { card: 'summary_large_image', title, description, images: defaultTwitterImages },
  };
}

export default async function GoodbyePage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'goodbye' });

  return (
    <main lang={locale} className="flex-grow bg-slate-900 text-white flex items-center">
      <div className="w-full max-w-3xl mx-auto px-6 py-16 sm:py-24">
        <p className="font-bold text-xl tracking-tight">
          Open <span className="text-sky-300">Market</span>
        </p>

        <h1 className="mt-12 text-5xl sm:text-6xl font-black tracking-tight leading-tight text-white">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-200 to-yellow-200">{t('titleLine1')}</span>
          <br />
          {t('titleLine2')}
        </h1>
        <p className="mt-6 text-lg text-slate-300 leading-relaxed">{t('body')}</p>

        <section className="mt-10 bg-white/10 border border-white/20 rounded-2xl p-6 sm:p-8">
          <Heart size={28} className="text-yellow-400" aria-hidden="true" />
          <h2 className="mt-4 text-2xl font-bold text-white">{t('sellersTitle')}</h2>
          <p className="mt-2 text-slate-200 leading-relaxed">{t('sellersBody')}</p>
          <h2 className="mt-6 text-2xl font-bold text-white">{t('communityTitle')}</h2>
          <p className="mt-2 text-slate-200 leading-relaxed">{t('communityBody')}</p>
        </section>

        <h2 className="mt-10 text-lg font-bold text-white">{t('listingsTitle')}</h2>
        <p className="mt-2 text-slate-300 leading-relaxed">{t('listingsBody')}</p>

        <div className="mt-10 flex flex-col sm:flex-row gap-4">
          <a href={BLUESKY_URL} className="px-8 py-4 bg-yellow-400 text-slate-900 rounded-full font-bold text-sm text-center hover:bg-yellow-300 transition-colors">
            {t('bluesky')}
          </a>
          <a href={GITHUB_URL} className="px-8 py-4 border border-white/20 text-white rounded-full font-bold text-sm text-center hover:bg-white/10 transition-colors">
            {t('github')}
          </a>
        </div>

        <nav aria-label={t('language')} className="mt-12 pt-6 border-t border-white/10 flex gap-6 text-sm">
          {LANGUAGES.map((l) => (
            // Plain anchors: these paths only exist through the proxy rewrite.
            <a
              key={l.locale}
              href={l.href}
              lang={l.locale}
              aria-current={l.locale === locale ? 'page' : undefined}
              className={l.locale === locale ? 'text-white font-semibold' : 'text-slate-300 hover:text-white'}
            >
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </main>
  );
}
