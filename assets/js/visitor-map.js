(function () {
  var container = document.getElementById('visitorMapCard');
  if (!container || typeof window.WORLD_MAP_PATH !== 'string') return;

  var W = 800;
  var H = 311;
  var MAX_LAT = 82;
  var SPAN_LAT = 140;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  var svg = document.getElementById('visitorMapSvg');
  var landPath = document.getElementById('visitorMapLand');
  var dotsLayer = document.getElementById('visitorMapDots');
  var tooltip = document.getElementById('visitorMapTooltip');
  var elSince = document.getElementById('statSince');
  var elViews = document.getElementById('statViews');
  var elVisitors = document.getElementById('statVisitors');
  var elCountries = document.getElementById('statCountries');

  if (landPath) {
    landPath.setAttribute('d', window.WORLD_MAP_PATH);
  }

  function project(lat, lon) {
    var clampedLat = Math.max(-58, Math.min(MAX_LAT, lat));
    return {
      x: ((lon + 180) / 360) * W,
      y: ((MAX_LAT - clampedLat) / SPAN_LAT) * H
    };
  }

  function formatNum(n) {
    return typeof n === 'number' ? n.toLocaleString('en-US') : '—';
  }

  function showTooltip(evt, label) {
    if (!tooltip || !svg) return;
    tooltip.textContent = label;
    tooltip.classList.add('is-visible');
    var rect = svg.getBoundingClientRect();
    var relX = evt.clientX - rect.left;
    var relY = evt.clientY - rect.top;
    tooltip.style.left = Math.max(12, Math.min(rect.width - 12, relX)) + 'px';
    tooltip.style.top = Math.max(8, relY - 10) + 'px';
  }

  function hideTooltip() {
    if (tooltip) tooltip.classList.remove('is-visible');
  }

  function renderData(data) {
    if (elSince && data.since) elSince.textContent = 'Visitors since ' + data.since;
    if (elViews) elViews.textContent = formatNum(data.totalViews);
    if (elVisitors) elVisitors.textContent = formatNum(data.uniqueVisitors);
    if (elCountries) elCountries.textContent = formatNum(data.countryCount);

    if (!dotsLayer) return;
    while (dotsLayer.firstChild) dotsLayer.removeChild(dotsLayer.firstChild);

    var points = Array.isArray(data.points) ? data.points : [];
    points.forEach(function (pt) {
      if (typeof pt.lat !== 'number' || typeof pt.lon !== 'number') return;
      var pos = project(pt.lat, pt.lon);
      var count = pt.count || 1;
      var haloR = 5.5 + Math.min(7.5, Math.log(count + 1) * 2.1);
      var coreR = 2.7 + Math.min(2.6, Math.log(count + 1) * 0.75);

      var g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('class', 'visitor-pin');

      var halo = document.createElementNS(SVG_NS, 'circle');
      halo.setAttribute('cx', pos.x.toFixed(1));
      halo.setAttribute('cy', pos.y.toFixed(1));
      halo.setAttribute('r', haloR.toFixed(1));
      halo.setAttribute('class', 'visitor-pin-halo');

      var core = document.createElementNS(SVG_NS, 'circle');
      core.setAttribute('cx', pos.x.toFixed(1));
      core.setAttribute('cy', pos.y.toFixed(1));
      core.setAttribute('r', coreR.toFixed(1));
      core.setAttribute('class', 'visitor-pin-core');

      var place = [pt.city, pt.country].filter(Boolean).join(', ') || 'Visitor';
      var label = place + ' · ' + count + (count === 1 ? ' visitor' : ' visitors');

      var titleEl = document.createElementNS(SVG_NS, 'title');
      titleEl.textContent = label;
      g.appendChild(titleEl);
      g.appendChild(halo);
      g.appendChild(core);

      g.addEventListener('mouseenter', function (e) { showTooltip(e, label); });
      g.addEventListener('mousemove', function (e) { showTooltip(e, label); });
      g.addEventListener('mouseleave', hideTooltip);
      dotsLayer.appendChild(g);
    });
  }

  // On local file:// preview, display subtle illustrative markers so layout can be inspected offline
  if (window.location.protocol === 'file:') {
    renderData({
      since: 'Dec 2026 (Local Preview)',
      totalViews: 42,
      uniqueVisitors: 18,
      countryCount: 6,
      points: [
        { lat: 60.2, lon: 24.7, city: 'Espoo', country: 'FI', count: 6 },
        { lat: 22.3, lon: 114.2, city: 'Hong Kong', country: 'HK', count: 5 },
        { lat: 59.3, lon: 18.1, city: 'Stockholm', country: 'SE', count: 2 },
        { lat: 47.4, lon: 8.5, city: 'Zurich', country: 'CH', count: 2 },
        { lat: 42.4, lon: -71.1, city: 'Boston', country: 'US', count: 2 },
        { lat: 1.3, lon: 103.8, city: 'Singapore', country: 'SG', count: 1 }
      ]
    });
    return;
  }

  fetch('/api/visit', { method: 'POST', credentials: 'omit' })
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function (data) {
      renderData(data);
    })
    .catch(function () {
      // Quietly keep the clean map silhouette if API is unavailable
    });
})();
