(() => {
  const $ = id => document.getElementById(id);
  const stage = $('stage'), bg = $('bg'), fg = $('digits'), audio = $('audio');
  const ctx = fg.getContext('2d');
  const q = new URLSearchParams(location.search);
  const store = {
    get:k => { try { return localStorage.getItem(k); } catch { return null; } },
    set:(k,v) => { try { localStorage.setItem(k,v); } catch {} }
  };
  let demo = q.get('mode') === 'video', demoFrom = Date.now();
  let sound = false, scale = 1, bgScale = 1;
  document.body.classList.toggle('wide', q.get('ratio') === '16x9' || store.get('wide') === '1');
  Background.init(bg);
  if(CONFIG.logo){ $('logo').src = CONFIG.logo; $('logo').hidden = false; }

  function resize(){
    const W = stage.clientWidth, H = stage.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // альбомная: вписываем кадр 1280×720; портрет: по ширине цифр
    const css = W >= H ? Math.min(W/1280, H/720) : W/780;
    scale = css*dpr;
    fg.width = Math.round(W*dpr); fg.height = Math.round(H*dpr);
    const k = Math.min(1, 1600/Math.max(fg.width, fg.height)); // фон легче для телефонов
    bg.width = Math.round(fg.width*k); bg.height = Math.round(fg.height*k);
    bgScale = scale*k;
  }
  new ResizeObserver(resize).observe(stage);
  addEventListener('resize', resize);
  resize();

  // текущее время в миллисекундах от начала суток
  function now(){
    const d = new Date();
    if(demo){
      const [h,m,s] = CONFIG.demoStart;
      return (h*3600+m*60+s)*1000 + (Date.now()-demoFrom);
    }
    return (d.getHours()*3600+d.getMinutes()*60+d.getSeconds())*1000 + d.getMilliseconds();
  }

  // звук — 60-секундная дорожка, привязанная к секундной стрелке
  function sync(force){
    if(!sound || audio.seeking || !(audio.duration > 0)) return;
    const want = (now() % 60000)/1000;
    if(want >= audio.duration - .05) return;
    let diff = Math.abs(audio.currentTime - want);
    diff = Math.min(diff, audio.duration - diff);
    if(force || diff > .3) audio.currentTime = want;
  }
  audio.addEventListener('playing', () => sync(false));
  setInterval(() => sync(false), 1000);

  async function setSound(on){
    if(on){
      try {
        sound = true;
        await audio.play();
        sync(true);
      } catch { sound = false; }
    } else { sound = false; audio.pause(); }
    $('bSound').textContent = 'Звук: ' + (sound ? 'вкл' : 'выкл');
    $('start').hidden = true;
    wake();
  }

  async function wake(){ // чтобы экран не гас
    try { await navigator.wakeLock?.request('screen'); } catch {}
  }
  document.addEventListener('visibilitychange', () => { if(!document.hidden){ wake(); sync(true); } });

  $('start').onclick = () => setSound(true);
  $('bSound').onclick = () => setSound(!sound);
  const modeLabel = () => $('bMode').textContent = demo ? 'Время: как во время рестарта' : 'Время: моё';
  $('bMode').onclick = () => { demo = !demo; demoFrom = Date.now(); modeLabel(); sync(true); };
  modeLabel();
  const ratioLabel = () => $('bRatio').textContent = document.body.classList.contains('wide') ? 'Кадр: 16:9' : 'Кадр: весь экран';
  $('bRatio').onclick = () => {
    store.set('wide', document.body.classList.toggle('wide') ? '1' : '0');
    ratioLabel(); resize();
  };
  ratioLabel();
  const root = document.documentElement;
  if(!root.requestFullscreen && !root.webkitRequestFullscreen) $('bFull').hidden = true;
  $('bFull').onclick = () => {
    if(document.fullscreenElement || document.webkitFullscreenElement)
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
  };
  addEventListener('keydown', e => {
    if(e.code === 'KeyM') setSound(!sound);
    if(e.code === 'KeyF') $('bFull').click();
  });

  let idle;
  const active = () => {
    document.body.classList.remove('idle');
    clearTimeout(idle);
    idle = setTimeout(() => document.body.classList.add('idle'), 3500);
  };
  ['pointermove','pointerdown','keydown'].forEach(e => addEventListener(e, active));
  active();

  const two = n => String(n).padStart(2,'0');
  function frame(ts){
    const t = now(), s = Math.floor(t/1000);
    const hh = two(Math.floor(s/3600)%24), mm = two(Math.floor(s/60)%60), ss = two(s%60);
    Background.draw(ts/1000, (t%60000)/1000, bgScale);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,fg.width,fg.height);
    ctx.setTransform(scale,0,0,scale,fg.width/2,fg.height/2);
    Digits.draw(ctx, hh, mm, ss, ts/1000);
    fg.setAttribute('aria-label', `${hh}:${mm}:${ss}`);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
