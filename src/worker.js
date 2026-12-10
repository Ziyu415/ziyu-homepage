const STATS_KEY = 'stats:v1';
const BOT_RE = /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|headless|curl|wget|python|postman|lighthouse|pagespeed|monitor|uptime|ahrefs|semrush|bytespider|gptbot|claudebot|perplexitybot|oai-searchbot|meta-externalagent|duckduckbot|yandex|baiduspider|bingpreview/i;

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
  const pointList = Object.values(stats.points || {})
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
      const lat = Math.round(rawLat * 10) / 10;
      const lon = Math.round(rawLon * 10) / 10;
      const key = `${lat},${lon}`;
      if (stats.points[key]) {
        stats.points[key].count += 1;
        if (!stats.points[key].city && city) stats.points[key].city = city;
      } else {
        stats.points[key] = { lat, lon, city, country, count: 1 };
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
    if (url.pathname === '/api/visit') {
      if (request.method === 'GET' || request.method === 'POST') {
        return handleVisit(request, env);
      }
      return new Response('Method Not Allowed', { status: 405 });
    }
    return env.ASSETS.fetch(request);
  }
};
