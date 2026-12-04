// src/app/api/og/listing/route.tsx
//
// Serves the listing card as an image. The seller's own share post fetches it
// from the browser, because the renderer only runs on the server. The bot does
// not go through here — it calls renderListingCard directly, so its card is
// never one HTTP hop away from the post that needs it.

import { NextRequest } from 'next/server';
import { renderListingCard } from '@/lib/og/listing-card';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const uri = req.nextUrl.searchParams.get('uri');
  if (!uri) return new Response('uri required', { status: 400 });

  try {
    const card = await renderListingCard(uri);
    return new Response(card as BodyInit, {
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=3600',
        // Netlify's edge keys its cache on the path alone unless told
        // otherwise, and every card this route returns is decided entirely by
        // `uri`. Without this the first listing requested is served for every
        // listing afterwards — which is exactly what happened: the guitar's
        // card came back for the Migro licence.
        'Netlify-Vary': 'query=uri',
      },
    });
  } catch (err) {
    console.error('[og/listing] failed:', err);
    return new Response('could not render', { status: 500 });
  }
}
