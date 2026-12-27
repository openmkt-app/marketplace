import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import NewListingsClosed from '@/components/marketplace/NewListingsClosed';

export const metadata: Metadata = {
  title: 'New listings are closed | Open Market',
  robots: { index: false },
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <NewListingsClosed />;
}
