/* Duvar Mobile. Store referrals and anonymous daily counters. No persistent state. */
(() => {
  'use strict';
  if (!['duvarmobile.com','www.duvarmobile.com'].includes(location.hostname) ||
      location.protocol !== 'https:') return;

  const onPlay = document.body.classList.contains('dm-play');
  const page = onPlay ? 'play' : 'home';
  const packages = new Map([['com.runvok','runvok'], ['com.duvarmobile.traprunrivals','trr'], ['com.duvarmobile.beadigo','fill']]);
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

  // Each request is a single aggregate increment. Keep all identifiers, URLs,
  // timestamps and arbitrary query values out of the payload.
  if (typeof fetch !== 'function') return;
  const counter = 'https://duvar-oyun-sayaci.umutcanduvarci.chatgpt.site/v1/count';
  function count(action,game='-',placement='-',stage='-') {
    try {
      void fetch(counter, {
        method:'POST', mode:'cors', credentials:'omit', redirect:'error',
        keepalive:true, cache:'no-store', referrerPolicy:'no-referrer',
        body:[page,channel,game,action,placement,stage].join('|')
      }).catch(()=>{});
    } catch {} // Counting must never block playback or navigation.
  }

  // A view is one visible page load, or one return from the back/forward cache.
  let viewed=false;
  function visible(){
    if(!viewed && !document.hidden && !document.prerendering){
      viewed=true;
      count('view');
    }
  }
  document.addEventListener('visibilitychange',visible);
  document.addEventListener('prerenderingchange',visible);
  window.addEventListener('pageshow',e=>{ if(e.persisted) viewed=false; visible(); });
  visible();

  // This state exists only on the open page. The three games never share progress.
  const watched=new Set(), completed=new Set();
  const player=onPlay && document.querySelector('dialog video');
  if(player){
    const clips=new Map([['media/runvok.mp4','runvok'],['media/trap-run-rivals.mp4','trr'],['media/fill-jars.mp4','fill']]);
    const clip=()=>clips.get(player.getAttribute('src'));
    let playing=null;
    player.addEventListener('emptied',()=>{playing=null});
    player.addEventListener('playing',()=>{
      const game=clip();
      if(!game || playing===game)return;
      playing=game;
      watched.add(game);
      count('start',game);
    });
    player.addEventListener('ended',()=>{
      const game=playing;
      playing=null;
      if(!game || game!==clip() || !(player.duration>0))return;
      let seconds=0;
      for(let i=0;i<player.played.length;i++)seconds+=player.played.end(i)-player.played.start(i);
      if(seconds<player.duration*0.95)return;
      completed.add(game);
      count('finish',game);
    });
  }

  function storeClick(e) {
    if(!e.isTrusted || e.defaultPrevented || (e.type==='auxclick'?e.button!==1:e.button!==0))return;
    const link=e.target.closest?.('a.download[href],a.card-btn[href]');
    if(!link)return;
    const u=new URL(link.href,location.href);
    if(u.origin!=='https://play.google.com' || u.pathname!=='/store/apps/details')return;
    const game=packages.get(u.searchParams.get('id'));
    if(!game)return;
    // One increment per action, with two breakdowns. Modal links are cloned dynamically.
    count('click',game,link.closest('dialog')?'modal':'card',
          completed.has(game)?'complete':watched.has(game)?'started':'none');
  }
  document.addEventListener('click',storeClick,{passive:true});
  document.addEventListener('auxclick',storeClick,{passive:true});
})();
