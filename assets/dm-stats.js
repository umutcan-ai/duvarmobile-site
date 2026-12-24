/* Duvar Mobile home + play. No changes to navigation or media controls. */
(() => {
  'use strict';
  if (!['duvarmobile.com','www.duvarmobile.com'].includes(location.hostname) ||
      location.protocol !== 'https:') return;

  const onPlay = document.body.classList.contains('dm-play');
  const page = onPlay ? 'play' : 'home';
  const packages = new Map([
    ['com.runvok', 'runvok'],
    ['com.duvarmobile.traprunrivals', 'trr'],
    ['com.duvarmobile.beadigo', 'fill_jars']
  ]);
  const games = {runvok:'RUNVOK', trr:'Trap Run Rivals', fill_jars:'Fill Jars'};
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
  let channel = tagged, referral = '';
  try {
    const from = new URL(document.referrer);
    const h = from.hostname.toLowerCase();
    if (h && !['duvarmobile.com','www.duvarmobile.com'].includes(h)) {
      for (const [host, name] of hosts) {
        if (h === host || h.endsWith('.'+host)) {
          channel ||= name;
          referral = 'https://'+host+'/';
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
  const gameFor = a => {
    if (!a) return;
    const u = new URL(a.href, location.href);
    if (u.origin === 'https://play.google.com' && u.pathname === '/store/apps/details')
      return packages.get(u.searchParams.get('id'));
  };
  for (const a of document.querySelectorAll('a.download[href],a.card-btn[href]')) {
    const game = gameFor(a);
    if (!game) continue;
    const u = new URL(a.href);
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

  const id = 'G-0YF71WCT1V', key = 'dm-stats-choice-v1', lifetime = 180*86400;
  const read = () => {
    try {
      const pref = JSON.parse(localStorage.getItem(key));
      if (pref && pref.until > Date.now() && ['yes','no'].includes(pref.choice)) return pref.choice;
    } catch {}
    return '';
  };
  let choice = read(), active = false, loaded = false;
  const started = new Set(), finished = new Set();
  function gtag() { (window.dataLayer ||= []).push(arguments); }
  const privacy = {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
  function enable() {
    if (choice !== 'yes' || active) return;
    active = true;
    window['ga-disable-'+id] = false;
    if (loaded) {
      gtag('consent','update',{...privacy,analytics_storage:'granted'});
      return;
    }
    loaded = true;
    gtag('consent','default',{...privacy,analytics_storage:'granted'});
    gtag('js', new Date());
    const url = new URL(onPlay ? '/play/' : '/',location.origin);
    if (channel !== 'direct') {
      url.searchParams.set('utm_source',channel);
      url.searchParams.set('utm_medium',via);
      url.searchParams.set('utm_campaign','duvar_web');
    }
    gtag('config',id,{
      page_location:url.href, page_referrer:referral, page_title:onPlay?'Duvar Mobile | Play':'Duvar Mobile | Home',
      site_section:page, traffic_channel:channel, site_language:document.documentElement.lang,
      allow_google_signals:false, allow_ad_personalization_signals:false,
      cookie_prefix:'dmweb', cookie_expires:lifetime, cookie_update:false, cookie_flags:'SameSite=Lax;Secure',
      cookie_domain:'duvarmobile.com', send_page_view:true
    });
    const script=document.createElement('script');
    script.async=true;
    script.referrerPolicy='no-referrer';
    script.src='https://www.googletagmanager.com/gtag/js?id='+id;
    document.head.append(script);
  }
  function disable() {
    active = false;
    started.clear(); finished.clear();
    window['ga-disable-'+id] = true;
    if (loaded) gtag('consent','update',{...privacy,analytics_storage:'denied'});
    try {
      for (const pair of document.cookie.split(';')) {
        const name=pair.trim().split('=')[0];
        if (/^dmweb[_A-Za-z0-9]+$/.test(name)) {
          for (const scope of ['',';Domain=duvarmobile.com'])
            document.cookie=name+'=;Path=/;Max-Age=0;Secure'+scope;
        }
      }
    } catch {}
  }
  function record(game,action,extra={}) {
    if (!active || !game) return;
    gtag('event',game+'_'+action,{
      send_to:id,content_group:games[game],game_id:game,site_section:page,
      traffic_channel:channel,site_language:document.documentElement.lang,
      ...extra
    });
  }
  // The preview dialog reuses one native video and clones the card's Play link.
  const video = document.querySelector('dialog video');
  if (video) {
    const clips = new Map([['media/runvok.mp4','runvok'],['media/trap-run-rivals.mp4','trr'],['media/fill-jars.mp4','fill_jars']]);
    let playing = null;
    video.addEventListener('emptied',()=>{playing=null});
    video.addEventListener('playing',()=>{
      const g=clips.get(video.getAttribute('src'));
      if (!g || playing === g) return;
      playing=g;
      if (!active) return;
      started.add(g);
      record(g,'video_start');
    });
    video.addEventListener('ended',()=>{
      const g=playing;
      playing=null;
      if (!active || !g || !started.has(g) || g!==clips.get(video.getAttribute('src'))) return;
      let watched=0;
      for(let i=0;i<video.played.length;i++) watched+=video.played.end(i)-video.played.start(i);
      if (!(video.duration>0 && watched>=video.duration*0.95)) return;
      finished.add(g);
      record(g,'video_complete');
    });
  }
  function onLink(e) {
    if (!active || e.defaultPrevented || (e.type==='auxclick' ? e.button!==1 : e.button!==0)) return;
    const a=e.target.closest?.('a.download[href],a.card-btn[href]');
    const g=gameFor(a);
    if (!g) return;
    const placement = a.closest('dialog')?'video':'card';
    record(g,'play_click',{placement,video_state:finished.has(g)?'complete':started.has(g)?'started':'none'});
    // These are subsets of play_click, not additional store clicks.
    if (started.has(g)) record(g,'after_video',{placement});
    if (finished.has(g)) record(g,'after_complete',{placement});
  }
  document.addEventListener('click',onLink);
  document.addEventListener('auxclick',onLink);

  // A compact choice in the footer. No remote analytics request until opt-in.
  const labels = {
    en:['Allow Google Analytics cookies to measure visits, video views and store clicks?','Allow','Decline','Privacy','Analytics settings'],
    tr:['Ziyaretleri, video izlemelerini ve mağaza tıklamalarını ölçmek için Google Analytics çerezlerine izin veriyor musun?','İzin ver','Reddet','Gizlilik','İstatistik tercihleri'],
    es:['¿Permites cookies de Google Analytics para medir visitas, reproducciones y clics en la tienda?','Permitir','Rechazar','Privacidad','Ajustes de estadísticas'],
    pt:['Permitir cookies do Google Analytics para medir visitas, visualizações de vídeos e cliques na loja?','Permitir','Recusar','Privacidade','Preferências de análise'],
    id:['Izinkan cookie Google Analytics untuk mengukur kunjungan, penayangan video, dan klik ke toko?','Izinkan','Tolak','Privasi','Pengaturan analisis'],
    vi:['Cho phép cookie Google Analytics để đo lượt truy cập, lượt xem video và lượt nhấp vào cửa hàng?','Cho phép','Từ chối','Quyền riêng tư','Cài đặt phân tích'],
    fil:['Payagan ang cookies ng Google Analytics para masukat ang mga pagbisita, panonood ng video at pag-click sa store?','Payagan','Tanggihan','Privacy','Mga setting ng analytics'],
    hi:['क्या विज़िट, वीडियो व्यू और स्टोर पर क्लिक मापने के लिए Google Analytics कुकी की अनुमति दें?','अनुमति दें','अस्वीकार करें','गोपनीयता','आंकड़ों की सेटिंग'],
    de:['Google Analytics-Cookies für Besuche, Videoaufrufe und Store-Klicks zulassen?','Zulassen','Ablehnen','Datenschutz','Analyse-Einstellungen'],
    fr:['Autoriser les cookies Google Analytics pour mesurer les visites, les vues de vidéos et les clics vers la boutique ?','Accepter','Refuser','Confidentialité','Préférences de mesure'],
    ar:['هل تسمح بملفات تعريف ارتباط Google Analytics لقياس الزيارات ومشاهدات الفيديو والنقرات على رابط المتجر؟','سماح','رفض','الخصوصية','إعدادات الإحصاءات']
  };
  const note=document.querySelector('.dm-notice');
  if (!note) return;
  const panel=document.createElement('div');
  panel.className='dm-stats';
  const make=(tag)=>{
    const el=document.createElement(tag);
    if(tag==='button') el.type='button';
    panel.append(el);
    return el;
  };
  const label=make('span'),yes=make('button'),no=make('button'),info=make('a'),edit=make('button');
  info.href='/privacy/#website';info.target='_blank';info.rel='noreferrer noopener';
  let expanded=!choice;
  function render(){
    const lang=document.documentElement.lang;
    const words=Object.prototype.hasOwnProperty.call(labels,lang)?labels[lang]:labels.en;
    [label,yes,no,info,edit].forEach((el,i)=>{
      el.textContent=words[i];
      el.hidden=el===edit?expanded:!expanded;
    });
    yes.setAttribute('aria-pressed',String(choice==='yes'));
    no.setAttribute('aria-pressed',String(choice==='no'));
  }
  function select(value){
    choice=value;
    try {localStorage.setItem(key,JSON.stringify({choice,until:Date.now()+lifetime*1000}))} catch {}
    expanded=false;render();edit.focus({preventScroll:true});
    if(choice==='yes') enable(); else disable();
  }
  yes.onclick=()=>select('yes');
  no.onclick=()=>select('no');
  edit.onclick=()=>{expanded=true;render();(choice==='yes'?yes:no).focus({preventScroll:true})};
  const sync=()=>{
    const fresh=read();
    if (fresh===choice) return;
    choice=fresh;expanded=!choice;render();
    if (choice==='yes') enable(); else disable();
  };
  window.addEventListener('storage',e=>{if(e.key===key || e.key===null) sync()});
  window.addEventListener('pageshow',e=>{if(e.persisted) sync()});
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  render();
  note.before(panel);
  if (choice==='yes') enable();
})();
