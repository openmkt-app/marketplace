import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from './i18n/routing';
import { goodbyeLocale } from './lib/sunset';

const withLocale = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  // From the closing date on, every page is the goodbye page. The page sits
  // outside [locale] so it does not inherit the navbar and footer, whose links
  // would all lead back to it.
  const locale = goodbyeLocale(
    request.nextUrl.pathname,
    routing.locales,
    routing.defaultLocale,
  );
  if (locale) {
    return NextResponse.rewrite(new URL(`/goodbye/${locale}`, request.url));
  }

  return withLocale(request);
}

export const config = {
  // Skip API/XRPC routes, OAuth, well-known endpoints, Next internals, and
  // static files. Static-file detection uses an explicit extension list —
  // a generic `\.[a-z0-9]+$` would wrongly skip Bluesky handles
  // (e.g. `/store/auad.bsky.social`) and at:// listing URIs that contain
  // literal dots in the path (`app.openmkt.marketplace.listing`).
  matcher: [
    '/((?!api|xrpc|oauth|oauth-client-metadata\\.json|\\.well-known|_next|_vercel|.*\\.(?:ico|png|jpg|jpeg|gif|webp|svg|css|js|mjs|map|json|webmanifest|xml|txt|html|woff|woff2|ttf|otf|eot|pdf|mp4|webm|avif)$).*)',
  ],
};
