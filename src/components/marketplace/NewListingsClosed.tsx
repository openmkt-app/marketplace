import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

/** Stands where the create and import forms were, for old links to them. */
export default function NewListingsClosed() {
  const t = useTranslations('newListingsClosed');
  return (
    <div className="max-w-lg mx-auto px-4 py-16">
      <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-3">{t('title')}</h1>
        <p className="text-gray-600 mb-8 leading-relaxed">{t('body')}</p>
        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <Link href="/my-listings" className="px-6 py-3 bg-slate-900 text-white rounded-full text-sm font-semibold hover:bg-slate-800 hover:text-white transition-colors">
            {t('myListings')}
          </Link>
          <Link href="/browse" className="px-6 py-3 bg-gray-100 text-gray-700 rounded-full text-sm font-semibold hover:bg-gray-200 transition-colors">
            {t('browse')}
          </Link>
        </div>
      </div>
    </div>
  );
}
