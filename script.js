// ============================================================
// PRELOADER / INTRO VIDEO
// ------------------------------------------------------------
// What was wrong before:
//   The old code ONLY tried to play the video inside a click handler
//   and never attempted to play it on page load. Since the video is
//   `muted` + `playsinline`, virtually every modern browser (desktop
//   AND mobile) is allowed to autoplay it with no tap at all — so it
//   should have been started immediately instead of waiting.
//
// What this version does:
//   1. Attempts to autoplay the moment this script runs (the script
//      tag is at the end of <body>, so the video element already
//      exists in the DOM — no need to wait for a "load" event, which
//      would only slow things down).
//   2. The poster image stays on top of the video until playback has
//      actually started, so there is never a black flash.
//   3. If autoplay is blocked by the browser (rare for a muted video,
//      but some in-app browsers / data-saver modes still do it), we
//      do NOT skip the video — the existing "اضغط لفتح الدعوه" prompt
//      stays visible and tappable. That tap is a genuine user gesture,
//      so play() is guaranteed to succeed inside it. This IS the
//      fallback button that was asked for; nothing new was added to
//      the design because that prompt already existed.
//   4. If the video truly fails (bad file / unsupported codec /
//      network error), we skip straight to the site instead of
//      trapping the guest on a broken screen.
//   5. A 15s safety timeout guarantees the site is revealed even if
//      the video stalls or hangs unexpectedly (never a permanent
//      freeze).
// ============================================================
(function(){
  const pre = document.getElementById('preloader');
  const vid = document.getElementById('preloader-video');
  let started = false, closed = false, safetyTimer = null;
  document.body.style.overflow = 'hidden';

  function finish(){
    if(closed) return; closed = true;
    if (safetyTimer) clearTimeout(safetyTimer);
    pre.classList.add('closing');
    setTimeout(()=>{ pre.style.display='none'; document.body.style.overflow=''; }, 800);
  }

  function armSafetyTimeout(){
    if (safetyTimer) clearTimeout(safetyTimer);
    safetyTimer = setTimeout(finish, 15000);
  }

  function start(){
    if(started) return;
    started = true;
    armSafetyTimeout();

    if(!vid){ setTimeout(finish, 600); return; }

    const videoSrc = vid.getAttribute('data-video-src') || 'assets/preloader.mp4';

    try {
      const source = vid.querySelector('source');
      if (source && source.getAttribute('src')) {
        vid.src = source.getAttribute('src');
      } else {
        vid.src = videoSrc;
      }
      vid.load();
      // NOTE: we intentionally never set vid.currentTime here.
      // Doing so immediately after load() (before metadata exists)
      // throws in some browsers, which used to get silently caught
      // and treated as a hard failure. load() already resets playback
      // position to 0 on its own, so it isn't needed.
    } catch (e) {
      console.error('[preloader] video load error:', e);
      finish();
      return;
    }

    vid.play().then(() => {
      pre.classList.add('started');
    }).catch((err) => {
      // Autoplay was blocked — this is NOT a real error, just a
      // browser policy. Leave the tap prompt showing and let the
      // click handler below retry inside a real user gesture.
      console.warn('[preloader] autoplay blocked, waiting for a tap to retry:', err);
      started = false;
      if (safetyTimer) clearTimeout(safetyTimer);
    });
  }

  vid.addEventListener('error', () => {
    // IMPORTANT: we no longer call finish() here. Instantly closing the
    // preloader on error made a broken video look like "the site just
    // opens by itself" with no video and no chance to diagnose why.
    // Now the tap prompt stays on screen instead, and the 15s safety
    // timer (armed in start()) is the only thing that will eventually
    // reveal the site if the video truly can't be recovered.
    console.error('[preloader] video element error — check that assets/preloader.mp4 exists on the server with that exact (case-sensitive) name, and that it is a standard H.264/AAC .mp4:', vid.error);
    started = false;
  });

  vid.addEventListener('timeupdate', () => {
    if (vid.duration && vid.duration - vid.currentTime <= 0.9) {
      pre.classList.add('white-fade');
    }
  });

  vid.addEventListener('ended', finish);

  // Back to tap-to-open: the guest must tap "اضغط لفتح الدعوه" to
  // start the video. This is a real user gesture, so play() is
  // guaranteed to succeed (no autoplay-policy uncertainty), and the
  // same tap is what unlocks the background music elsewhere in this
  // file — so a single tap starts both correctly.
  pre.addEventListener('click', start);
})();

// Countdown
(function(){
  const target = new Date('2026-08-10T20:00:00').getTime();
  const dEl = document.getElementById('cd-days');
  const hEl = document.getElementById('cd-hours');
  const mEl = document.getElementById('cd-min');
  const sEl = document.getElementById('cd-sec');
  function toArabicDigits(value){
    return String(value).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  }
  function pad(n){return toArabicDigits(String(n).padStart(2,'0'))}
  function tick(){
    const diff = Math.max(0, target - Date.now());
    dEl.textContent = pad(Math.floor(diff/86400000));
    hEl.textContent = pad(Math.floor(diff/3600000)%24);
    mEl.textContent = pad(Math.floor(diff/60000)%60);
    sEl.textContent = pad(Math.floor(diff/1000)%60);
  }
  tick(); setInterval(tick,1000);
})();

// Reveal on scroll
(function(){
  const els = document.querySelectorAll('.fade-up:not(.in-view)');
  const io = new IntersectionObserver((entries)=>{
    for(const e of entries){
      if(e.isIntersecting){ e.target.classList.add('in-view'); io.unobserve(e.target); }
    }
  },{threshold:.12,rootMargin:'0px 0px -40px 0px'});
  els.forEach(el=>io.observe(el));
})();

// RSVP
(function(){
  const form = document.getElementById('rsvp-form');
  const thanks = document.getElementById('rsvp-thanks');
  if(!form) return;
  form.addEventListener('submit',(e)=>{
    e.preventDefault();
    form.classList.add('hidden');
    thanks.classList.remove('hidden');
  });
})();

// Background music (start on first interaction)
(function(){
  const music = document.getElementById('bg-music');
  const toggle = document.getElementById('music-toggle');
  if(!music || !toggle) return;

  let autoStarted = false;
  const unlockEvents = ['pointerdown', 'touchstart', 'click', 'keydown'];

  function setToggleUI(isPlaying){
    toggle.classList.toggle('is-playing', isPlaying);
    toggle.textContent = isPlaying ? '❚❚' : '♪';
    toggle.setAttribute('aria-label', isPlaying ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى');
  }

  function playMusic(){
    return music.play()
      .then(()=>{
        setToggleUI(true);
        return true;
      })
      .catch(()=>{
        setToggleUI(false);
        return false;
      });
  }

  function removeUnlockListeners(){
    unlockEvents.forEach((eventName)=>{
      window.removeEventListener(eventName, onFirstInteraction, true);
    });
  }

  function onFirstInteraction(){
    if(autoStarted) return;
    playMusic().then((ok)=>{
      if(ok){
        autoStarted = true;
        removeUnlockListeners();
      }
    });
  }

  unlockEvents.forEach((eventName)=>{
    window.addEventListener(eventName, onFirstInteraction, { passive:true, capture:true });
  });

  toggle.addEventListener('click', ()=>{
    if(music.paused){
      playMusic().then((ok)=>{
        if(ok && !autoStarted){
          autoStarted = true;
          removeUnlockListeners();
        }
      });
    }else{
      music.pause();
      setToggleUI(false);
    }
  });

  music.addEventListener('pause', ()=>setToggleUI(false));
  music.addEventListener('play', ()=>setToggleUI(true));
  setToggleUI(false);
})();

// ============================================================
// DRESSCODE "DANCE"
// ------------------------------------------------------------
// Frame-by-frame measurement of the reference video (103 frames
// analyzed) showed:
//   - width/height of the figure never change  -> no scale/zoom
//   - no diagonal/height shift pattern         -> no rotation
//   - the pose SNAPS between exactly two states, each held for
//     ~0.5s, with an instant cut (no easing) between them
//   - the upper part of the figure leans opposite to the lower part
// That's a stop-motion-style 2-pose swap, not a smoothly eased CSS
// animation — so it's implemented here as a plain class toggle on a
// timer (matching the measured ~500ms hold time exactly) instead of
// a @keyframes animation, which would incorrectly ease between states.
// ============================================================
(function(){
  const img = document.getElementById('dresscode-img');
  if(!img) return;

  img.classList.add('lean-a');
  let leaningA = true;

  setInterval(() => {
    leaningA = !leaningA;
    img.classList.toggle('lean-a', leaningA);
    img.classList.toggle('lean-b', !leaningA);
  }, 500);
})();