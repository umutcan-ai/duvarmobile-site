/* Add non-personal referral labels only to the three Duvar Mobile store links. */
(() => {
  'use strict';
  if (!['duvarmobile.com','www.duvarmobile.com'].includes(location.hostname) ||
      location.protocol !== 'https:') return;

  // Retire only the prior optional site analytics data, leaving language settings alone.
  try { localStorage.removeItem('dm-stats-choice-v1'); } catch {}
  try {
    for (const pair of document.cookie.split(';')) {
      const name = pair.trim().split('=')[0];
      if (!/^dmweb_?ga(?:_0YF71WCT1V)?$/.test(name)) continue;
      for (const scope of ['', ';Domain=duvarmobile.com']) {
        document.cookie = name + '=;Path=/;Max-Age=0;Secure' + scope;
      }
    }
  } catch {}

  const onPlay = document.body.classList.contains('dm-play');
  const page = onPlay ? 'play' : 'home';
  const packages = new Set(['com.runvok', 'com.duvarmobile.traprunrivals', 'com.duvarmobile.beadigo']);
  const params = new URLSearchParams(location.search);
  // Keep only a small set of public channel names, never account or click IDs.
  const aliases = new Map([
    ['duvar_test','duvar_test'],['ig','instagram'],['instagram','instagram'],['facebook','facebook'],['fb','facebook'],
    ['threads','threads'],['th','threads'],['meta','meta'],['youtube','youtube'],
    ['tiktok','tiktok'],['google','google'],['whatsapp','whatsapp'],['x','x'],['twitter','x']
  ]);
  const hosts = new Map([
    ['threads.net','threads'],['threads.com','threads'],['instagram.com','instagram'],
    ['facebook.com','facebook'],['fb.com','facebook'],['youtube.com','youtube'],
    ['youtu.be','youtube'],['tiktok.com','tiktok'],['google.com','google'],
    ['whatsapp.com','whatsapp'],['t.co','x'],['x.com','x']
  ]);
  const tagged = aliases.get((params.get('utm_source') || '').toLowerCase());
  let channel = tagged;
  try {
    const from = new URL(document.referrer);
    const h = from.hostname.toLowerCase();
    if (h && !['duvarmobile.com','www.duvarmobile.com'].includes(h)) {
      for (const [host, name] of hosts) {
        if (h === host || h.endsWith('.'+host)) {
          channel ||= name;
          break;
        }
      }
      channel ||= 'other';
    }
  } catch {}
  channel ||= 'direct';
  const medium = (params.get('utm_medium') || '').toLowerCase();
  const via = ['social','paid_social','organic','cpc','referral','bio','story','post'].includes(medium)
    ? medium : channel === 'google' ? 'organic' : channel === 'other' ? 'referral' : 'social';

  // Store listing acquisition reports use fixed campaign labels, not person IDs.
  for (const a of document.querySelectorAll('a.download[href],a.card-btn[href]')) {
    const u = new URL(a.href, location.href);
    if (u.origin !== 'https://play.google.com' || u.pathname !== '/store/apps/details' ||
        !packages.has(u.searchParams.get('id'))) continue;
    if (u.searchParams.has('referrer') || u.searchParams.has('utm_source')) continue;
    const tags = new URLSearchParams({
      utm_source:'duvarmobile', utm_medium:'referral', utm_campaign:page+'_'+channel
    });
    u.searchParams.set('referrer', tags.toString());
    for (const [k,v] of tags) u.searchParams.set(k,v);
    a.href = u.href;
  }
  if (!onPlay && channel !== 'direct' && channel !== 'other') {
    for (const a of document.querySelectorAll('a[href="play/"]')) {
      const u = new URL(a.href);
      u.searchParams.set('utm_source',channel);
      u.searchParams.set('utm_medium',via);
      a.href = u.href;
    }
  }
})();
