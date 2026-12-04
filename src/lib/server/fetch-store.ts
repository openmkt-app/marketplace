// src/lib/server/fetch-store.ts
// Server-side utility for fetching store/seller data (used by generateMetadata)

import { BskyAgent } from '@atproto/api';
import { READ_COLLECTIONS, SHOP_COLLECTION, SHOP_RKEY } from '../commerce/collections';
import { fetchListings as fetchListingsFromAppView } from '../commerce/appview';
import { normalizeListings } from '../commerce/hydrate';
import { normalizeShop } from '../commerce/normalize';
import type { Shop } from '../commerce/types';
import { toLegacyListing, toLegacyListings } from '../commerce/legacy';
import type { MarketplaceListing } from '../marketplace-client';

export type SellerProfile = {
  did: string;
  handle: string;
  displayName?: string;
  description?: string;
  avatar?: string;
  banner?: string;
  followersCount?: number;
  followsCount?: number;
  postsCount?: number;
  createdAt?: string;
};

/**
 * A listing ready to hand straight to ListingCard.
 *
 * This used to carry only the five fields the metadata generator needed, so
 * the store page threw it away and refetched everything in the browser. Card
 * rendering wants category, condition and location too, and they cost nothing
 * extra here — they were already fetched and then discarded.
 */
export type StoreListing = MarketplaceListing & {
  uri: string;
  cid: string;
  authorDid: string;
  authorHandle: string;
  authorDisplayName?: string;
  authorAvatarCid?: string;
  formattedImages?: Array<{
    thumbnail: string;
    fullsize: string;
    mimeType: string;
  }>;
};

/**
 * How long a store page will wait on the index before reading the PDS instead.
 *
 * Above the cold-tunnel case rather than below it, which is the opposite of
 * where this started. The fallback is not a cheap consolation: it costs a
 * handle resolution, a PLC lookup and one request per collection, and it
 * regularly ran three to ten seconds while the function sat there holding the
 * request open. Giving the index long enough to actually answer is cheaper than
 * the thing that runs when it does not.
 */
const APPVIEW_BUDGET_MS = 3500;

/**
 * How long a store page will wait on the seller's PDS when the index has
 * already answered.
 *
 * The PDS is read alongside the index, not after it, so on a normal visit this
 * costs nothing extra. The budget only decides what happens when the PDS is
 * slow: the page goes out with the index's answer rather than waiting.
 */
const PDS_BUDGET_MS = 2500;

/** Resolves to null if the promise has not settled in time. */
function within<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** Avatar URLs look like https://cdn.bsky.app/img/avatar/plain/did:plc:…/bafkrei…@jpeg */
function extractAvatarCid(avatarUrl?: string): string | undefined {
  if (!avatarUrl) return undefined;
  const match = avatarUrl.match(/\/(bafkrei[a-z0-9]+)@/);
  return match ? match[1] : undefined;
}

export type StoreData = {
  profile: SellerProfile;
  listings: StoreListing[];
  listingsCount: number;
  /** Null when the seller has no shop record yet. */
  shop: Shop | null;
};

/**
 * Read the seller's shop record from their PDS.
 *
 * Never throws: a store page without a shop record is the normal state for a
 * seller who has not saved a listing since the commerce collection landed, and
 * the page falls back to their Bluesky profile exactly as it always has.
 */
async function fetchShop(pdsEndpoint: string, did: string): Promise<Shop | null> {
  try {
    const agent = new BskyAgent({ service: pdsEndpoint });
    const res = await agent.api.com.atproto.repo.getRecord({
      repo: did,
      collection: SHOP_COLLECTION,
      rkey: SHOP_RKEY,
    });
    if (!res.data?.value) return null;
    return normalizeShop(res.data.value as Record<string, any>, {
      uri: res.data.uri,
      cid: res.data.cid,
      authorDid: did,
    });
  } catch {
    return null;
  }
}

/** Resolve a DID's PDS, falling back to bsky.social. */
async function resolvePds(did: string): Promise<string> {
  try {
    const didDoc = await fetch(`https://plc.directory/${did}`).then(r => r.json());
    const pdsService = didDoc.service?.find(
      (s: { id: string; type: string; serviceEndpoint: string }) =>
        s.id === '#atproto_pds' || s.type === 'AtprotoPersonalDataServer'
    );
    return pdsService?.serviceEndpoint || 'https://bsky.social';
  } catch {
    return 'https://bsky.social';
  }
}

export async function fetchStoreByHandle(handle: string): Promise<StoreData | null> {
  try {
    const decodedHandle = decodeURIComponent(handle);

    // Create a public agent to fetch data
    const agent = new BskyAgent({ service: 'https://public.api.bsky.app' });

    // Fetch the user's profile
    const profileResult = await agent.getProfile({ actor: decodedHandle });

    if (!profileResult.success) {
      return null;
    }

    const profileData = profileResult.data;

    const profile: SellerProfile = {
      did: profileData.did,
      handle: profileData.handle,
      displayName: profileData.displayName,
      description: profileData.description,
      avatar: profileData.avatar,
      banner: profileData.banner,
      followersCount: profileData.followersCount,
      followsCount: profileData.followsCount,
      postsCount: profileData.postsCount,
      createdAt: profileData.createdAt,
    };

    const author = {
      authorDid: profileData.did,
      authorHandle: profileData.handle,
      authorDisplayName: profileData.displayName,
      authorAvatarCid: extractAvatarCid(profileData.avatar),
    };

    // The seller's PDS, resolved once and shared by the shop read and the
    // listings read below — they used to each pay their own PLC lookup.
    const pdsPromise = resolvePds(profileData.did);

    // Started here, awaited after the listings. The shop record does not depend
    // on them, so it overlaps rather than adding a round trip to the page.
    const shopPromise = pdsPromise.then(pds => fetchShop(pds, profileData.did));

    // Listings straight from the seller's PDS, which is the source of truth.
    // Null means the PDS did not answer.
    //
    // This used to run only when the index failed to answer. But an index
    // that answers can still be wrong: it learns about records from a live
    // stream, and anything published while that stream was down never
    // arrives. A seller then sees their store missing items they can see in
    // their own repo. Reading the PDS every time is what catches that, and it
    // also drops listings the seller deleted that the index still holds.
    const directPromise = pdsPromise.then(async (pds): Promise<StoreListing[] | null> => {
      const pdsAgent = new BskyAgent({ service: pds });

      // A store's listings span both collections during the migration.
      const listingsResults = await Promise.all(
        READ_COLLECTIONS.map(collection =>
          pdsAgent.api.com.atproto.repo
            .listRecords({ repo: profileData.did, collection, limit: 100 })
            .catch(() => null)
        )
      );

      // Every collection failing is the PDS not answering, not an empty store.
      if (listingsResults.every(result => !result?.success)) return null;

      const rawRecords = listingsResults.flatMap(result =>
        result?.success ? result.data.records : []
      );

      // Images come from the normalized `images` array rather than a regex over
      // the stringified record, which matched any CID anywhere in it.
      return normalizeListings(
        rawRecords.map(record => ({
          record: record.value as any,
          uri: record.uri,
          cid: record.cid,
          authorDid: profileData.did,
        }))
      ).map(listing => ({
        ...(toLegacyListing(listing) as any),
        ...author,
      }));
    }).catch(() => null);

    // The budget matters because this blocks the page. A warm index answers in
    // about 130ms; the client's default would wait six seconds for a cold
    // tunnel before giving up.
    const indexed = await fetchListingsFromAppView({
      did: profileData.did,
      limit: 100,
      timeoutMs: APPVIEW_BUDGET_MS,
    });

    let listings: StoreListing[];

    if (indexed) {
      // The PDS has been loading the whole time the index was; give it a
      // little longer, and fall back to the index's answer if it is slow.
      listings =
        (await within(directPromise, PDS_BUDGET_MS)) ??
        toLegacyListings(indexed).map(listing => ({
          ...(listing as any),
          ...author,
        }));
    } else {
      // No index: the PDS is all there is, however long it takes.
      listings = (await directPromise) ?? [];
    }

    // Sort by creation date (newest first)
    listings.sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return {
      profile,
      listings,
      listingsCount: listings.length,
      shop: await shopPromise,
    };
  } catch (error) {
    console.error('Failed to fetch store data:', error);
    return null;
  }
}
