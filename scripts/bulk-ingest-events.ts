#!/usr/bin/env tsx
/**
 * scripts/bulk-ingest-events.ts
 *
 * Crawls major Indian event platforms (District, Eventbrite, AllEvents) across
 * major cities, extracts structured event details & real posters, deduplicates
 * against existing Supabase events, publishes them live, and processes poster variants.
 *
 * Usage:
 *   npx tsx scripts/bulk-ingest-events.ts
 *   npx tsx scripts/bulk-ingest-events.ts --target 120 --concurrency 4
 */

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { fetchListingPage, extractEventLinks, detectPlatform } from '../src/lib/aggregation/crawler';
import { areDuplicates } from '../src/lib/aggregation/dedup';
import { extractEventFromText, isValidEventPoster } from '../src/lib/ai/eventExtractor';
import { calculateEventSurety } from '../src/lib/eventSurety';
import { processPoster } from '../src/lib/posters/processPoster';

// Load .env.local if present
const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  content.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const idx = trimmed.indexOf('=');
      if (idx !== -1) {
        const k = trimmed.slice(0, idx).trim();
        const v = trimmed.slice(idx + 1).trim();
        if (!process.env[k]) {
          process.env[k] = v;
        }
      }
    }
  });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error('[Error] NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false },
});

const args = process.argv.slice(2);
function getArg(flag: string, fallback: number): number {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) return parseInt(args[idx + 1], 10) || fallback;
  return fallback;
}

const TARGET_NEW = getArg('--target', 115);
const CONCURRENCY = getArg('--concurrency', 4);

const LISTING_SOURCES: { url: string; fallbackCity: string }[] = [
  // District.in
  { url: 'https://www.district.in/events', fallbackCity: 'Mumbai' },
  // Eventbrite India
  { url: 'https://www.eventbrite.com/d/india--mumbai/events/', fallbackCity: 'Mumbai' },
  { url: 'https://www.eventbrite.com/d/india--bengaluru/events/', fallbackCity: 'Bengaluru' },
  { url: 'https://www.eventbrite.com/d/india--new-delhi/events/', fallbackCity: 'New Delhi' },
  { url: 'https://www.eventbrite.com/d/india--pune/events/', fallbackCity: 'Pune' },
  { url: 'https://www.eventbrite.com/d/india--hyderabad/events/', fallbackCity: 'Hyderabad' },
  { url: 'https://www.eventbrite.com/d/india--chennai/events/', fallbackCity: 'Chennai' },
  { url: 'https://www.eventbrite.com/d/india--goa/events/', fallbackCity: 'Goa' },
  { url: 'https://www.eventbrite.com/d/india--kolkata/events/', fallbackCity: 'Kolkata' },
  { url: 'https://www.eventbrite.com/d/india--ahmedabad/events/', fallbackCity: 'Ahmedabad' },
  { url: 'https://www.eventbrite.com/d/india--jaipur/events/', fallbackCity: 'Jaipur' },
  // AllEvents India
  { url: 'https://allevents.in/mumbai', fallbackCity: 'Mumbai' },
  { url: 'https://allevents.in/bangalore', fallbackCity: 'Bengaluru' },
  { url: 'https://allevents.in/new%20delhi', fallbackCity: 'New Delhi' },
  { url: 'https://allevents.in/pune', fallbackCity: 'Pune' },
  { url: 'https://allevents.in/hyderabad', fallbackCity: 'Hyderabad' },
  { url: 'https://allevents.in/chennai', fallbackCity: 'Chennai' },
  { url: 'https://allevents.in/goa', fallbackCity: 'Goa' },
  { url: 'https://allevents.in/ahmedabad', fallbackCity: 'Ahmedabad' },
  { url: 'https://allevents.in/kolkata', fallbackCity: 'Kolkata' },
  { url: 'https://allevents.in/jaipur', fallbackCity: 'Jaipur' },
];

async function main() {
  console.log('='.repeat(70));
  console.log(`🚀 BULK MULTI-PLATFORM EVENT INGESTION (Target: ${TARGET_NEW} new live events)`);
  console.log('='.repeat(70));

  // 1. Load existing events for fast deduplication
  const { data: existingRows, error: fetchErr } = await supabase
    .from('events')
    .select('id, title, start_at, location_name, city, external_ticket_url, slug');

  if (fetchErr) {
    console.error('[Error] Failed to load existing events:', fetchErr.message);
    process.exit(1);
  }

  const existingUrls = new Set<string>();
  const existingCandidates: { id: string; name: string; date: string | null; venue: string }[] = [];

  for (const row of existingRows || []) {
    if (row.external_ticket_url) {
      existingUrls.add(row.external_ticket_url.trim().replace(/\/+$/, '').toLowerCase());
    }
    existingCandidates.push({
      id: row.id,
      name: row.title,
      date: row.start_at ? new Date(row.start_at).toISOString().split('T')[0] : null,
      venue: row.location_name || row.city || '',
    });
  }
  console.log(`Loaded ${existingCandidates.length} existing events for deduplication.`);

  // 2. Crawl listing pages in parallel batches
  const byPlatform: Record<string, { url: string; fallbackCity: string }[]> = {};
  const seenCandidateUrls = new Set<string>();

  for (let i = 0; i < LISTING_SOURCES.length; i += 4) {
    const batch = LISTING_SOURCES.slice(i, i + 4);
    await Promise.all(
      batch.map(async (src) => {
        try {
          const html = await fetchListingPage(src.url);
          const links = extractEventLinks(html);
          const plat = detectPlatform(src.url);
          if (!byPlatform[plat]) byPlatform[plat] = [];
          let fresh = 0;
          for (const link of links) {
            const norm = link.trim().replace(/\/+$/, '').toLowerCase();
            if (existingUrls.has(norm) || seenCandidateUrls.has(norm)) continue;
            seenCandidateUrls.add(norm);
            byPlatform[plat].push({ url: link, fallbackCity: src.fallbackCity });
            fresh++;
          }
          console.log(`  [Crawl] ${plat} (${src.fallbackCity}): ${links.length} found, ${fresh} new`);
        } catch (err: any) {
          console.warn(`  [Crawl Warn] ${src.url}: ${err.message}`);
        }
      })
    );
  }

  // Interleave platforms (District first, then alternating Eventbrite & AllEvents)
  const queue: { url: string; fallbackCity: string; platform: string }[] = [];
  const platforms = Object.keys(byPlatform);
  let idx = 0;
  let addedAny = true;
  while (addedAny) {
    addedAny = false;
    for (const plat of platforms) {
      const item = byPlatform[plat][idx];
      if (item) {
        queue.push({ ...item, platform: plat });
        addedAny = true;
      }
    }
    idx++;
  }

  console.log(`\nTotal unique candidate URLs queued: ${queue.length}`);
  if (queue.length === 0) {
    console.log('No new candidate URLs found. Exiting.');
    return;
  }

  // 3. Process candidates with bounded concurrency until TARGET_NEW inserted
  let insertedCount = 0;
  let skippedDup = 0;
  let skippedInvalid = 0;
  let failedCount = 0;
  let cursor = 0;
  const statsByPlatform: Record<string, number> = {};
  const statsByCity: Record<string, number> = {};

  const nowMs = Date.now();

  async function worker() {
    while (true) {
      if (insertedCount >= TARGET_NEW) return;
      const myIdx = cursor++;
      if (myIdx >= queue.length) return;

      const { url, fallbackCity, platform } = queue[myIdx];
      try {
        const extracted = await extractEventFromText(url);
        const title = (extracted.title || '').trim();
        if (!title || title.length < 4 || title.toLowerCase().includes('extracted event')) {
          skippedInvalid++;
          continue;
        }

        // Require a real event poster image
        if (!extracted.cover_image_url || !isValidEventPoster(extracted.cover_image_url)) {
          skippedInvalid++;
          continue;
        }

        const startAtDate =
          extracted.start_at && !isNaN(new Date(extracted.start_at).getTime())
            ? new Date(extracted.start_at)
            : new Date(nowMs + 3 * 86400000);

        // Skip events that ended in the past
        if (startAtDate.getTime() < nowMs - 12 * 3600 * 1000) {
          skippedInvalid++;
          continue;
        }

        const city = (extracted.city || fallbackCity || 'Mumbai').trim();
        const venue = (extracted.venue_name && extracted.venue_name !== 'TBA' ? extracted.venue_name : `${city} Venue`).trim();
        const dateStr = startAtDate.toISOString().split('T')[0];

        // Deduplicate against existing + newly inserted events
        let isDup = false;
        for (const cand of existingCandidates) {
          if (areDuplicates({ name: title, date: dateStr, venue }, cand)) {
            isDup = true;
            break;
          }
        }
        if (isDup) {
          skippedDup++;
          continue;
        }

        if (insertedCount >= TARGET_NEW) return;

        const slugBase = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 45);
        const uniqueSlug = `${slugBase || 'vibe-event'}-${Math.random().toString(36).substring(2, 6)}`;

        const startAtIso = startAtDate.toISOString();
        const endAtIso =
          extracted.end_at && !isNaN(new Date(extracted.end_at).getTime())
            ? new Date(extracted.end_at).toISOString()
            : new Date(startAtDate.getTime() + 3 * 3600 * 1000).toISOString();

        const venueAddress = extracted.location_address || `${venue}, ${city}, India`;
        const surety = calculateEventSurety({
          title,
          venue_name: venue,
          location_address: venueAddress,
          city,
          start_at: startAtIso,
          end_at: endAtIso,
          price_text: extracted.price_text,
          description: extracted.description,
          cover_image_url: extracted.cover_image_url,
          external_ticket_url: url,
          is_external: true,
          is_duplicate: false,
        });

        const insertPayload = {
          slug: uniqueSlug,
          title,
          tagline: extracted.tagline || `Live on ${platform}`,
          description:
            extracted.description && extracted.description.length > 20
              ? extracted.description
              : `${title} in ${city}. Book tickets directly on ${platform}.`,
          cover_image_url: extracted.cover_image_url,
          template: 'grove',
          theme: {
            palette: 'forest',
            font: 'Inter',
            bg_style: 'solid',
            button_style: 'solid',
            confidence_score: surety.score / 100,
            approval_status: 'approved',
            admin_approved: true,
            is_duplicate: false,
          },
          sections: { speakers: false, agenda: false, gallery: false, faq: false },
          event_type: 'in-person',
          category: extracted.category || 'music',
          location_name: venue,
          location_address: venueAddress,
          city,
          start_at: startAtIso,
          end_at: endAtIso,
          timezone: 'Asia/Kolkata',
          confidence_score: surety.score / 100,
          is_public: true,
          status: 'live',
          ai_generated: true,
          source_type: 'external',
          source_platform: platform,
          external_ticket_url: url,
          external_price_text: extracted.price_text || 'See booking page',
          is_duplicate: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        const { data: saved, error: insertErr } = await supabase
          .from('events')
          .insert(insertPayload)
          .select('id, cover_image_url')
          .single();

        if (insertErr || !saved) {
          failedCount++;
          console.warn(`  [Insert Err] ${title}: ${insertErr?.message}`);
          continue;
        }

        // Record immediately for in-memory dedup across workers
        existingCandidates.push({ id: saved.id, name: title, date: dateStr, venue });
        insertedCount++;
        statsByPlatform[platform] = (statsByPlatform[platform] || 0) + 1;
        statsByCity[city] = (statsByCity[city] || 0) + 1;

        // Process poster variants
        if (saved.cover_image_url) {
          await processPoster({ eventId: saved.id, sourceUrl: saved.cover_image_url }).catch(() => {});
        }

        if (insertedCount % 10 === 0 || insertedCount <= 5) {
          console.log(`  ✅ [${insertedCount}/${TARGET_NEW}] (${platform} · ${city}) ${title}`);
        }
      } catch (err: any) {
        failedCount++;
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  console.log('\n' + '='.repeat(70));
  console.log('📊 BULK INGESTION COMPLETE');
  console.log(`Inserted (Live): ${insertedCount}`);
  console.log(`Skipped (Duplicates): ${skippedDup}`);
  console.log(`Skipped (No poster / invalid / past): ${skippedInvalid}`);
  console.log(`Failed: ${failedCount}`);
  console.log('By Platform:', statsByPlatform);
  console.log('By City:', statsByCity);
  console.log('='.repeat(70));
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
