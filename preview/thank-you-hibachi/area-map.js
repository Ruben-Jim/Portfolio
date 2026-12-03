/* Thank You Hibachi preview: service-area map (home + link page).
   Spotlight style: everything outside the service region is dimmed, the region
   gets a glowing red outline, and each area has a tappable label that opens the
   instant quote with that area picked. Uses Leaflet + OpenStreetMap's own tiles
   (free, no API key). Zones are approximate: swap in the chef's real coverage
   when building the real site. */
(function () {
  var el = document.getElementById('tyh-map');
  if (!el || !window.L) return;

  var AREAS = [
    { name: 'San Fernando Valley', q: 'SFV', side: 'up', c: [34.205, -118.50], r: 17000 },
    { name: 'Los Angeles', q: 'Los Angeles', side: 'left', c: [34.00, -118.27], r: 21000 },
    { name: 'Orange County', q: 'Orange County', side: 'down', c: [33.70, -117.84], r: 22000 },
    { name: 'Inland Empire', q: 'Inland Empire', side: 'right', c: [34.00, -117.40], r: 30000 },
    { name: 'San Diego', q: 'San Diego', side: '', c: [32.86, -117.13], r: 26000 }
  ];

  // One outline around the whole service region (lat, lng), clockwise from the Valley.
  var REGION = [
    [34.36, -118.70], [34.40, -118.42], [34.30, -118.12], [34.20, -117.80], [34.26, -117.36],
    [34.12, -117.06], [33.90, -117.02], [33.68, -117.12], [33.46, -117.10], [33.22, -116.98],
    [33.02, -116.88], [32.78, -116.86], [32.58, -116.96], [32.53, -117.13], [32.68, -117.27],
    [32.98, -117.31], [33.20, -117.42], [33.42, -117.63], [33.60, -117.92], [33.72, -118.12],
    [33.73, -118.43], [33.96, -118.54], [34.05, -118.66], [34.16, -118.76], [34.30, -118.77]
  ];

  var compact = el.hasAttribute('data-compact');
  var touch = window.matchMedia('(pointer: coarse)').matches;
  var map = L.map(el, {
    zoomSnap: 0.25, scrollWheelZoom: false, dragging: !touch, tap: false,
    zoomControl: !touch && !compact, attributionControl: true
  });
  map.setView([33.6, -117.7], 8);

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 12, minZoom: 7,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);

  // Spotlight: a huge dark sheet with the service region cut out of it.
  var WORLD = [[-85, -180], [-85, 180], [85, 180], [85, -180]];
  L.polygon([WORLD, REGION], { stroke: false, fillColor: '#0B0A09', fillOpacity: 0.82, interactive: false }).addTo(map);
  var region = L.polygon(REGION, {
    color: '#E8261F', weight: 2.5, opacity: 0.95, fillColor: '#E8261F', fillOpacity: 0.06,
    className: 'tyh-region', interactive: false
  }).addTo(map);

  var listItems = document.querySelectorAll('[data-area]');
  var zones = [], pins = [];

  function activate(i, on) {
    zones[i].setStyle(on ? { opacity: 0.9, fillOpacity: 0.22 } : { opacity: 0, fillOpacity: 0 });
    var a = pins[i].getElement && pins[i].getElement();
    if (a) a.classList.toggle('on', on);
    for (var k = 0; k < listItems.length; k++) {
      if (+listItems[k].getAttribute('data-area') === i) listItems[k].classList.toggle('on', on);
    }
  }

  AREAS.forEach(function (a, i) {
    var href = '/quote/?area=' + encodeURIComponent(a.q);
    // Invisible until hovered; the whole zone is still tappable.
    var zone = L.circle(a.c, {
      radius: a.r, color: '#E8261F', weight: 2, opacity: 0, fillColor: '#E8261F', fillOpacity: 0
    }).addTo(map);
    zone.on('click', function () { location.href = href; });
    zone.on('mouseover', function () { activate(i, true); });
    zone.on('mouseout', function () { activate(i, false); });
    zones.push(zone);
    var pin = L.marker(a.c, {
      keyboard: false,
      icon: L.divIcon({
        className: 'tyh-pin', iconSize: [0, 0],
        html: '<a class="' + a.side + '" href="' + href + '"><span>&#9679;</span>' + a.name + '</a>'
      })
    }).addTo(map);
    pin.on('mouseover', function () { activate(i, true); });
    pin.on('mouseout', function () { activate(i, false); });
    pins.push(pin);
  });

  for (var k = 0; k < listItems.length; k++) {
    (function (li) {
      var i = +li.getAttribute('data-area');
      li.addEventListener('mouseenter', function () { activate(i, true); });
      li.addEventListener('mouseleave', function () { activate(i, false); });
      li.addEventListener('focus', function () { activate(i, true); });
      li.addEventListener('blur', function () { activate(i, false); });
    })(listItems[k]);
  }

  // Room at the edges so the side labels (LA left, IE right, Valley above) never get cut off.
  map.fitBounds(region.getBounds(), compact
    ? { paddingTopLeft: [80, 30], paddingBottomRight: [80, 14] }
    : { paddingTopLeft: [100, 44], paddingBottomRight: [100, 24] });
})();
