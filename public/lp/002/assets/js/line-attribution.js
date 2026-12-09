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
  };
  const storageKey = 'olune.line.oln_id';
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
  const destination = source ? routes[source] : defaultURL;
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
