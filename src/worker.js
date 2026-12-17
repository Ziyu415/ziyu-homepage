const STATS_KEY = 'stats:v1';
const BOT_RE = /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|headless|curl|wget|python|postman|lighthouse|pagespeed|monitor|uptime|ahrefs|semrush|bytespider|gptbot|claudebot|perplexitybot|oai-searchbot|meta-externalagent|duckduckbot|yandex|baiduspider|bingpreview/i;

// City-states / SARs always collapse to one canonical city entry
const CITY_STATES = {
  HK: { city: 'Hong Kong', country: 'HK', lat: 22.3, lon: 114.2 },
  SG: { city: 'Singapore', country: 'SG', lat: 1.3, lon: 103.8 },
  MO: { city: 'Macao', country: 'MO', lat: 22.2, lon: 113.5 }
};

// Major metro hubs: snaps sub-districts / suburbs (e.g. Xiangfu -> Hangzhou, Glenview -> Chicago) to clean city level
const METRO_HUBS = [
  // China & East Asia
  { city: 'Beijing', country: 'CN', lat: 39.9, lon: 116.4, r: 0.55 },
  { city: 'Shanghai', country: 'CN', lat: 31.2, lon: 121.5, r: 0.50 },
  { city: 'Shenzhen', country: 'CN', lat: 22.5, lon: 114.1, r: 0.30 },
  { city: 'Guangzhou', country: 'CN', lat: 23.1, lon: 113.3, r: 0.45 },
  { city: 'Hangzhou', country: 'CN', lat: 30.3, lon: 120.2, r: 0.45 },
  { city: 'Nanjing', country: 'CN', lat: 32.1, lon: 118.8, r: 0.45 },
  { city: 'Suzhou', country: 'CN', lat: 31.3, lon: 120.6, r: 0.35 },
  { city: 'Changsha', country: 'CN', lat: 28.2, lon: 112.9, r: 0.45 },
  { city: 'Wuhan', country: 'CN', lat: 30.6, lon: 114.3, r: 0.45 },
  { city: 'Chengdu', country: 'CN', lat: 30.7, lon: 104.1, r: 0.45 },
  { city: 'Chongqing', country: 'CN', lat: 29.6, lon: 106.5, r: 0.50 },
  { city: 'Xi\'an', country: 'CN', lat: 34.3, lon: 108.9, r: 0.45 },
  { city: 'Tianjin', country: 'CN', lat: 39.1, lon: 117.2, r: 0.40 },
  { city: 'Kunming', country: 'CN', lat: 25.0, lon: 102.7, r: 0.45 },
  { city: 'Hefei', country: 'CN', lat: 31.8, lon: 117.2, r: 0.45 },
  { city: 'Xiamen', country: 'CN', lat: 24.5, lon: 118.1, r: 0.35 },
  { city: 'Taipei', country: 'TW', lat: 25.0, lon: 121.5, r: 0.35 },
  { city: 'Tokyo', country: 'JP', lat: 35.7, lon: 139.7, r: 0.50 },
  { city: 'Osaka', country: 'JP', lat: 34.7, lon: 135.5, r: 0.45 },
  { city: 'Seoul', country: 'KR', lat: 37.6, lon: 127.0, r: 0.45 },
  // Europe & Nordic
  { city: 'Helsinki', country: 'FI', lat: 60.2, lon: 24.9, r: 0.40 },
  { city: 'Stockholm', country: 'SE', lat: 59.3, lon: 18.1, r: 0.40 },
  { city: 'Gothenburg', country: 'SE', lat: 57.7, lon: 12.0, r: 0.35 },
  { city: 'London', country: 'GB', lat: 51.5, lon: -0.1, r: 0.45 },
  { city: 'Cambridge', country: 'GB', lat: 52.2, lon: 0.1, r: 0.25 },
  { city: 'Oxford', country: 'GB', lat: 51.8, lon: -1.3, r: 0.25 },
  { city: 'Amsterdam', country: 'NL', lat: 52.4, lon: 4.9, r: 0.35 },
  { city: 'Paris', country: 'FR', lat: 48.9, lon: 2.3, r: 0.45 },
  { city: 'Frankfurt', country: 'DE', lat: 50.1, lon: 8.7, r: 0.40 },
  { city: 'Munich', country: 'DE', lat: 48.1, lon: 11.6, r: 0.40 },
  { city: 'Berlin', country: 'DE', lat: 52.5, lon: 13.4, r: 0.45 },
  { city: 'Zurich', country: 'CH', lat: 47.4, lon: 8.5, r: 0.35 },
  { city: 'Lausanne', country: 'CH', lat: 46.5, lon: 6.6, r: 0.30 },
  { city: 'Moscow', country: 'RU', lat: 55.8, lon: 37.6, r: 0.55 },
  // North America & Oceania
  { city: 'San Francisco Bay Area', country: 'US', lat: 37.5, lon: -122.2, r: 0.60 },
  { city: 'Los Angeles', country: 'US', lat: 34.1, lon: -118.2, r: 0.55 },
  { city: 'Seattle', country: 'US', lat: 47.6, lon: -122.3, r: 0.60 },
  { city: 'New York', country: 'US', lat: 40.7, lon: -74.0, r: 0.50 },
  { city: 'Boston', country: 'US', lat: 42.4, lon: -71.1, r: 0.45 },
  { city: 'Chicago', country: 'US', lat: 41.9, lon: -87.6, r: 0.50 },
  { city: 'Washington, D.C.', country: 'US', lat: 38.9, lon: -77.0, r: 0.45 },
  { city: 'Toronto', country: 'CA', lat: 43.7, lon: -79.4, r: 0.45 },
  { city: 'Montreal', country: 'CA', lat: 45.5, lon: -73.6, r: 0.40 },
  { city: 'Vancouver', country: 'CA', lat: 49.3, lon: -123.1, r: 0.40 },
  { city: 'Sydney', country: 'AU', lat: -33.9, lon: 151.2, r: 0.45 },
  { city: 'Melbourne', country: 'AU', lat: -37.8, lon: 145.0, r: 0.45 }
];

function normalizeLocation(rawLat, rawLon, rawCity, country) {
  if (country && CITY_STATES[country]) {
    const cs = CITY_STATES[country];
    return { key: `${cs.lat},${cs.lon}`, lat: cs.lat, lon: cs.lon, city: cs.city, country: cs.country };
  }

  // Snap to nearest matching metro hub within radius r (degrees)
  let bestHub = null;
  let bestDist = Infinity;
  for (const hub of METRO_HUBS) {
    if (country && hub.country !== country) continue;
    const d = Math.hypot(rawLat - hub.lat, rawLon - hub.lon);
    if (d <= hub.r && d < bestDist) {
      bestDist = d;
      bestHub = hub;
    }
  }
  if (bestHub) {
    return { key: `${bestHub.lat},${bestHub.lon}`, lat: bestHub.lat, lon: bestHub.lon, city: bestHub.city, country: bestHub.country };
  }

  // Clean up verbose suffixes like "Frankfurt am Main" or "District"
  const cleanCity = (rawCity || '')
    .replace(/\s+am\s+Main$/i, '')
    .replace(/\s+District$/i, '')
    .trim()
    .slice(0, 48);

  const lat = Math.round(rawLat * 10) / 10;
  const lon = Math.round(rawLon * 10) / 10;
  return { key: `${lat},${lon}`, lat, lon, city: cleanCity, country: country || '' };
}

function consolidatePoints(pointsMap) {
  const merged = {};
  for (const pt of Object.values(pointsMap || {})) {
    if (typeof pt.lat !== 'number' || typeof pt.lon !== 'number') continue;
    const norm = normalizeLocation(pt.lat, pt.lon, pt.city, pt.country);
    const cnt = pt.count || 1;
    if (merged[norm.key]) {
      merged[norm.key].count += cnt;
      if (!merged[norm.key].city && norm.city) merged[norm.key].city = norm.city;
    } else {
      merged[norm.key] = {
        lat: norm.lat,
        lon: norm.lon,
        city: norm.city,
        country: norm.country,
        count: cnt
      };
    }
  }
  return merged;
}

function defaultStats() {
  return {
    since: 'Dec 2026',
    totalViews: 0,
    uniqueVisitors: 0,
    countries: {},
    points: {},
    recentVisitors: {}
  };
}

async function hashVisitor(ip, day) {
  const data = new TextEncoder().encode(`${ip}|${day}|ziyuhu-org-v1`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < 6; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function toPublicPayload(stats, extra = {}) {
  const consolidated = consolidatePoints(stats.points);
  const pointList = Object.values(consolidated)
    .sort((a, b) => (b.count || 0) - (a.count || 0))
    .slice(0, 120);

  return {
    since: stats.since || 'Dec 2026',
    totalViews: stats.totalViews || 0,
    uniqueVisitors: stats.uniqueVisitors || 0,
    countryCount: Object.keys(stats.countries || {}).length,
    countries: stats.countries || {},
    points: pointList,
    ...extra
  };
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0'
    }
  });
}

async function handleVisit(request, env) {
  if (!env.VISITOR_KV) {
    return jsonResponse(toPublicPayload(defaultStats(), { configured: false }));
  }

  let stats = await env.VISITOR_KV.get(STATS_KEY, 'json');
  if (!stats || typeof stats !== 'object') {
    stats = defaultStats();
  }
  stats.countries = stats.countries || {};
  stats.points = stats.points || {};
  stats.recentVisitors = stats.recentVisitors || {};

  const url = new URL(request.url);
  const isPeek = url.searchParams.get('peek') === '1';
  const ua = request.headers.get('User-Agent') || '';
  const isBot = !ua || BOT_RE.test(ua);

  if (isPeek || isBot) {
    return jsonResponse(toPublicPayload(stats, { configured: true }));
  }

  const now = Math.floor(Date.now() / 1000);
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const visitorHash = await hashVisitor(ip, day);

  // Prune expired 24h visitor hashes
  for (const [k, ts] of Object.entries(stats.recentVisitors)) {
    if (now - ts > 86400) {
      delete stats.recentVisitors[k];
    }
  }

  // Consolidate any legacy district-level points into clean city-level hubs
  stats.points = consolidatePoints(stats.points);

  // Always count page views; count unique visitor + geo once per 24h per hashed IP
  stats.totalViews = (stats.totalViews || 0) + 1;

  if (!stats.recentVisitors[visitorHash]) {
    stats.recentVisitors[visitorHash] = now;
    stats.uniqueVisitors = (stats.uniqueVisitors || 0) + 1;

    const cf = request.cf || {};
    const country = typeof cf.country === 'string' && /^[A-Z]{2}$/.test(cf.country) && cf.country !== 'XX' && cf.country !== 'T1'
      ? cf.country
      : '';
    const city = typeof cf.city === 'string' ? cf.city.slice(0, 48) : '';
    const rawLat = Number(cf.latitude);
    const rawLon = Number(cf.longitude);

    if (country) {
      stats.countries[country] = (stats.countries[country] || 0) + 1;
    }

    if (Number.isFinite(rawLat) && Number.isFinite(rawLon) && Math.abs(rawLat) <= 90 && Math.abs(rawLon) <= 180 && (rawLat !== 0 || rawLon !== 0)) {
      const norm = normalizeLocation(rawLat, rawLon, city, country);
      if (stats.points[norm.key]) {
        stats.points[norm.key].count += 1;
        if (!stats.points[norm.key].city && norm.city) stats.points[norm.key].city = norm.city;
      } else {
        stats.points[norm.key] = {
          lat: norm.lat,
          lon: norm.lon,
          city: norm.city,
          country: norm.country,
          count: 1
        };
      }

      // Keep top 150 locations so the KV payload stays compact
      const entries = Object.entries(stats.points);
      if (entries.length > 150) {
        entries.sort((a, b) => (b[1].count || 0) - (a[1].count || 0));
        stats.points = Object.fromEntries(entries.slice(0, 150));
      }
    }
  }

  // Cap recentVisitors map in case of traffic spikes
  const recentEntries = Object.entries(stats.recentVisitors);
  if (recentEntries.length > 800) {
    recentEntries.sort((a, b) => b[1] - a[1]);
    stats.recentVisitors = Object.fromEntries(recentEntries.slice(0, 800));
  }

  await env.VISITOR_KV.put(STATS_KEY, JSON.stringify(stats));
  return jsonResponse(toPublicPayload(stats, { configured: true }));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.ziyuhu.org' || url.pathname === '/index.html') {
      const targetPath = url.pathname === '/index.html' ? '/' : url.pathname;
      return Response.redirect(`https://ziyuhu.org${targetPath}${url.search}`, 301);
    }
    if (url.pathname === '/api/visit') {
      if (request.method === 'GET' || request.method === 'POST') {
        return handleVisit(request, env);
      }
      return new Response('Method Not Allowed', { status: 405 });
    }
    return env.ASSETS.fetch(request);
  }
};
