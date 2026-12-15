/* OLUNE LINE destinations: 流入元分析URL対照表 F5:G9, checked 2026-12-04.
 * Edit only this map when the corresponding L Message URLs change.
 */
(() => {
  'use strict';
  const defaultURL = 'https://s.lmes.jp/landing-qr/2009572394-pVRJCTc4?uLand=sYJ0Eu';
  const routes = {
    Meta_ad_skin_202712: 'https://s.lmes.jp/landing-qr/2009572394-pVRJCTc4?uLand=kHOe9I',
    Meta_ad_diet_202712: 'https://s.lmes.jp/landing-qr/2009572394-pVRJCTc4?uLand=5lzjTL',
    Google_ad_skin_202712: 'https://s.lmes.jp/landing-qr/2009572394-pVRJCTc4?uLand=vcmaqJ',
    Google_ad_diet_202712: 'https://s.lmes.jp/landing-qr/2009572394-pVRJCTc4?uLand=b1VSu0',
    Google_ad_sleep_202712: 'https://s.lmes.jp/landing-qr/2009572394-pVRJCTc4?uLand=1WBui7',
  };
  // Meta ads counted one by one in L Message. An entry applies only on its own LP,
  // when utm_content (ad ID) and postcode in the landing URL both match.
  const adBaseURL = 'https://s.lmes.jp/landing-qr/2009572394-pVRJCTc4?uLand=kHOe9I';
  const adRoutes = [
    {lp: '/lp/002', adId: '120251993670480299', postcode: 'dakNva91Oog3j'},
    {lp: '/lp/002_01', adId: '120252104886380299', postcode: 'Vk8gGk9m3nKxY'},
  ];
  const storageKey = 'olune.line.oln_id';
  const adStorageKey = 'olune.line.ad';
  // Google Ads click IDs on the landing URL are passed on to the LINE destination.
  const clickIdNames = ['gclid', 'gbraid', 'wbraid'];
  const clickStorageKey = 'olune.line.click';
  const known = value => Object.prototype.hasOwnProperty.call(routes, value);
  let source = '';
  const params = new URLSearchParams(location.search);
  try {
    source = params.has('oln_id') ? params.get('oln_id') : sessionStorage.getItem(storageKey);
    source = known(source) ? source : '';
    if (source) sessionStorage.setItem(storageKey, source);
    else sessionStorage.removeItem(storageKey);
  } catch (_) {
    source = params.get('oln_id');
    source = known(source) ? source : '';
  }
  // Ad-specific route. It is kept for the tab session on the same LP (e.g. after the
  // logo link reloads the LP without its query) until another source is named.
  const lpPath = location.pathname.replace(/\/(?:index\.html)?$/, '');
  const adRoute = adRoutes.find(route => route.lp === lpPath && route.adId === params.get('utm_content') &&
      route.postcode === params.get('postcode'));
  let ad = adRoute ? {lp: adRoute.lp, postcode: adRoute.postcode, fbclid: params.get('fbclid') || ''} : null;
  try {
    if (ad) sessionStorage.setItem(adStorageKey, JSON.stringify(ad));
    else if (['oln_id', 'utm_content', 'postcode', 'fbclid', ...clickIdNames].some(name => params.has(name))) {
      sessionStorage.removeItem(adStorageKey);
    } else {
      const saved = JSON.parse(sessionStorage.getItem(adStorageKey) || 'null');
      if (saved && saved.lp === lpPath && adRoutes.some(route => route.lp === saved.lp && route.postcode === saved.postcode)) {
        ad = {lp: saved.lp, postcode: saved.postcode, fbclid: typeof saved.fbclid === 'string' ? saved.fbclid : ''};
      }
    }
  } catch (_) {}
  // Click IDs are kept for the tab session while the route stays the same, because
  // internal links and the LP logo reload the page without them.
  const routeKey = ad ? 'ad:' + ad.lp + ':' + ad.postcode : source;
  let clickIds = {};
  clickIdNames.forEach(name => { if (params.get(name)) clickIds[name] = params.get(name); });
  try {
    if (Object.keys(clickIds).length) sessionStorage.setItem(clickStorageKey, JSON.stringify({route: routeKey, ids: clickIds}));
    else {
      const saved = JSON.parse(sessionStorage.getItem(clickStorageKey) || 'null');
      if (saved && saved.route === routeKey && saved.ids && !params.has('fbclid')) {
        clickIdNames.forEach(name => { if (typeof saved.ids[name] === 'string' && saved.ids[name]) clickIds[name] = saved.ids[name]; });
      } else sessionStorage.removeItem(clickStorageKey);
    }
  } catch (_) {}
  const destination = (ad
    ? adBaseURL + '&postcode=' + encodeURIComponent(ad.postcode) + (ad.fbclid ? '&fbclid=' + encodeURIComponent(ad.fbclid) : '')
    : source ? routes[source] : defaultURL) +
    clickIdNames.map(name => clickIds[name] ? '&' + name + '=' + encodeURIComponent(clickIds[name]) : '').join('');
  function update(anchor) {
    const href = anchor.getAttribute('href');
    if (!href) return;
    let url;
    try { url = new URL(href, location.href); } catch (_) { return; }
    if (url.hostname === 's.lmes.jp' && url.pathname === '/landing-qr/2009572394-pVRJCTc4') {
      if (href !== destination) anchor.setAttribute('href', destination);
      return;
    }
    // Keep attribution on internal navigation, including links opened in a new tab.
    // Leave fragment-only anchors, assets, other domains and explicit campaign links alone.
    const pageLink = !/\.[a-z\d]+$/i.test(url.pathname.replace(/\/$/, '')) || /\.html$/i.test(url.pathname);
    if (source && url.origin === location.origin && /^https?:$/.test(url.protocol) &&
        !href.startsWith('#') && !url.searchParams.has('oln_id') && pageLink) {
      url.searchParams.set('oln_id', source);
      anchor.setAttribute('href', url.pathname + url.search + url.hash);
    }
  }
  function scan(root) {
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.matches?.('a[href]')) update(root);
    root.querySelectorAll('a[href]').forEach(update);
  }
  scan(document);
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') update(record.target);
      else record.addedNodes.forEach(scan);
    }
  }).observe(document.documentElement, {subtree: true, childList: true, attributes: true, attributeFilter: ['href']});
  document.addEventListener('click', event => {
    const anchor = event.target.closest?.('a[href]');
    if (anchor) update(anchor);
  }, true);
})();
