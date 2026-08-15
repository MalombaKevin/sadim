document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initHeroCarousel();
  initSadimbaFireworks();
  initHongeraStories();
  initMediaTabs();
  initMediaModal();
  initScrollSpy();
});

/* ============================================================
   Dark / light mode toggle
   ============================================================ */
function initThemeToggle(){
  const btn = document.getElementById('themeToggle');
  if (!btn) return;

  const root = document.documentElement;

  let saved = null;
  try { saved = localStorage.getItem('sadimba-theme'); } catch (e) { /* storage unavailable */ }

  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (saved === 'dark' || (!saved && prefersDark)){
    root.classList.add('dark-theme');
  }

  btn.addEventListener('click', () => {
    root.classList.toggle('dark-theme');
    const isDark = root.classList.contains('dark-theme');
    try { localStorage.setItem('sadimba-theme', isDark ? 'dark' : 'light'); } catch (e) { /* storage unavailable */ }
  });
}

/* ============================================================
   Hero photo carousel — single full-width slide, autoplay
   ============================================================ */
function initHeroCarousel(){
  const root = document.querySelector('.hero-carousel');
  if (!root) return;

  const track = root.querySelector('.carousel-track');
  const slides = Array.from(track.children);
  const prevBtn = root.querySelector('[data-prev]');
  const nextBtn = root.querySelector('[data-next]');
  const dotsWrap = root.querySelector('[data-dots]');

  let index = 0;
  let autoplayId = null;

  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    if (i === 0) dot.classList.add('active');
    dot.setAttribute('aria-label', `Go to photo ${i + 1}`);
    dot.addEventListener('click', () => goTo(i));
    dotsWrap.appendChild(dot);
  });
  const dots = Array.from(dotsWrap.children);

  function render(){
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === index));
  }

  function goTo(i){
    index = (i + slides.length) % slides.length;
    render();
  }

  function next(){ goTo(index + 1); }
  function prev(){ goTo(index - 1); }

  function startAutoplay(){
    stopAutoplay();
    autoplayId = setInterval(next, 5000);
  }
  function stopAutoplay(){
    if (autoplayId) clearInterval(autoplayId);
  }

  nextBtn.addEventListener('click', () => { next(); startAutoplay(); });
  prevBtn.addEventListener('click', () => { prev(); startAutoplay(); });

  root.addEventListener('mouseenter', stopAutoplay);
  root.addEventListener('mouseleave', startAutoplay);

  render();
  startAutoplay();
}

/* ============================================================
   Sadimba section — every 15 seconds, a burst of fireworks goes
   off behind the family letter. Skipped entirely when the user
   prefers reduced motion.
   ============================================================ */
function initSadimbaFireworks(){
  const fireworksLayer = document.querySelector('[data-fireworks]');
  if (!fireworksLayer) return;

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  const FIREWORK_BURSTS = 4;
  const FIREWORK_GAP = 260;
  const INTERVAL = 4000;

  function fireBurst(){
    for (let i = 0; i < FIREWORK_BURSTS; i++){
      setTimeout(() => launchFirework(fireworksLayer), i * FIREWORK_GAP);
    }
  }

  fireBurst();
  setInterval(fireBurst, INTERVAL);
}

/* One radial burst of sparks at a random spot inside the given layer;
   each spark animates itself out via CSS then the whole burst is
   discarded once the animation finishes. */
function launchFirework(layer){
  const colors = ['var(--color-gold)', 'var(--color-accent)', 'var(--color-green)', '#fff'];
  const originX = 15 + Math.random() * 70; // % of layer width
  const originY = 10 + Math.random() * 55; // % of layer height
  const sparkCount = 16 + Math.floor(Math.random() * 8);

  const firework = document.createElement('div');
  firework.className = 'firework';
  firework.style.left = `${originX}%`;
  firework.style.top = `${originY}%`;

  for (let i = 0; i < sparkCount; i++){
    const spark = document.createElement('span');
    spark.className = 'spark';
    const angle = (Math.PI * 2 * i) / sparkCount + Math.random() * 0.3;
    const distance = 40 + Math.random() * 60;
    spark.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
    spark.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
    spark.style.setProperty('--spark-color', colors[Math.floor(Math.random() * colors.length)]);
    spark.style.animationDelay = `${Math.random() * 80}ms`;
    firework.appendChild(spark);
  }

  layer.appendChild(firework);
  setTimeout(() => firework.remove(), 1100);
}

/* ============================================================
   Hongera — glowing-letter status circles that auto-scroll right
   to left in an endless marquee (with prev/next arrows to nudge it
   manually), plus the 9:16 story-viewer modal they open (a real
   photo from /sadimages for "image" stories, or an embedded
   YouTube video). Close button lives in a header strip at the top;
   while open you can move to the next/previous story via buttons,
   arrow keys, swipe, or mouse-wheel scroll.
   ============================================================ */
function initHongeraStories(){
  const track = document.querySelector('[data-story-track]');
  const overlay = document.querySelector('[data-modal-overlay]');
  if (!track || !overlay) return;

  // canonical story data, captured from the original (un-cloned) items
  const originalItems = Array.from(track.children);
  const stories = originalItems.map(el => ({
    title: el.dataset.title || '',
    meta: el.dataset.meta || '',
    desc: el.dataset.desc || '',
    mediaType: el.dataset.mediaType || 'image',
    youtube: el.dataset.youtube || '',
    image: el.dataset.image || '',
    letter: el.dataset.letter || '',
  }));

  // ---- modal elements ----
  const closeBtn = overlay.querySelector('[data-modal-close]');
  const titleEl = overlay.querySelector('[data-modal-title]');
  const metaEl = overlay.querySelector('[data-modal-meta]');
  const descEl = overlay.querySelector('[data-modal-desc]');
  const mediaEl = overlay.querySelector('[data-modal-media]');
  const progressEl = overlay.querySelector('[data-story-progress]');
  const prevBtn = overlay.querySelector('[data-story-prev]');
  const nextBtn = overlay.querySelector('[data-story-next]');
  const frame = overlay.querySelector('.story-frame');
  const modalBox = overlay.querySelector('.story-modal');
  const headerEl = overlay.querySelector('.story-modal-header');
  const captionEl = overlay.querySelector('.story-caption');

  // Size the whole card (header + 4:5 frame + caption) so it always fits
  // inside the viewport with visible space above and below — never
  // overlapping the top/bottom edges, even when the description is long
  // or the window is short.
  function sizeStoryModal(){
    const VERTICAL_MARGIN = 64; // total breathing room to leave (top + bottom)
    const viewportH = window.innerHeight;
    const maxModalH = Math.max(280, viewportH - VERTICAL_MARGIN);

    const MIN_WIDTH = 260; // never shrink the card below a readable width;
                           // on extreme short/landscape viewports the card
                           // instead scrolls internally (.story-modal has
                           // overflow-y:auto) rather than becoming a sliver

    function widthFor(headerH, captionH){
      const frameHeightCap = Math.max(160, maxModalH - headerH - captionH);
      const widthFromHeight = frameHeightCap * (4 / 5);
      const cap = Math.min(440, window.innerWidth * 0.9, widthFromHeight);
      return Math.min(Math.max(MIN_WIDTH, cap), window.innerWidth * 0.9);
    }

    // pass 1: measure header/caption at natural (unconstrained) width
    modalBox.style.width = '';
    let widthCap = widthFor(headerEl.offsetHeight, captionEl.offsetHeight);

    // pass 2: narrowing the card can wrap the caption onto more lines,
    // so re-measure at the candidate width and refine once more
    modalBox.style.width = `${Math.round(widthCap)}px`;
    widthCap = widthFor(headerEl.offsetHeight, captionEl.offsetHeight);

    modalBox.style.width = `${Math.round(widthCap)}px`;
  }

  let currentIndex = 0;

  // one progress segment per unique story
  stories.forEach(() => {
    const seg = document.createElement('span');
    seg.className = 'segment';
    seg.innerHTML = '<span></span>';
    progressEl.appendChild(seg);
  });
  const segments = Array.from(progressEl.children);

  function render(index){
    const story = stories[index];

    titleEl.textContent = story.title;
    metaEl.textContent = story.meta;
    descEl.textContent = story.desc;

    segments.forEach((seg, i) => seg.classList.toggle('active', i === index));

    mediaEl.innerHTML = '';
    if (story.mediaType === 'video' && story.youtube){
      const iframe = document.createElement('iframe');
      iframe.className = 'story-media-video';
      iframe.src = `https://www.youtube.com/embed/${story.youtube}?autoplay=1&rel=0&playsinline=1`;
      iframe.title = story.title || 'Video';
      iframe.setAttribute('frameborder', '0');
      iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
      iframe.setAttribute('allowfullscreen', '');
      mediaEl.appendChild(iframe);
    } else {
      const img = document.createElement('img');
      img.className = 'story-media-image';
      img.src = story.image;
      img.alt = story.title || '';
      mediaEl.appendChild(img);
    }

    sizeStoryModal();
  }

  function openModal(index){
    currentIndex = index;
    // reveal the overlay first so header/caption have real layout size
    // when render() measures them for sizeStoryModal()
    overlay.hidden = false;
    render(currentIndex);
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }

  function closeModal(){
    overlay.hidden = true;
    mediaEl.innerHTML = ''; // stop any video playback
    document.body.style.overflow = '';
  }

  function goTo(index){
    currentIndex = (index + stories.length) % stories.length;
    render(currentIndex);
  }
  function goNext(){ goTo(currentIndex + 1); }
  function goPrev(){ goTo(currentIndex - 1); }

  // wire a circle (original or its marquee clone) to open the modal
  // at its canonical story index
  function wireCircle(el, index){
    el.addEventListener('click', () => openModal(index));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' '){
        e.preventDefault();
        openModal(index);
      }
    });
  }

  originalItems.forEach((el, i) => wireCircle(el, i));

  // ---- endless marquee: duplicate the set once, drive transform via rAF ----
  originalItems.forEach((el, i) => {
    const clone = el.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.tabIndex = -1;
    wireCircle(clone, i);
    track.appendChild(clone);
  });

  const marquee = track.closest('.story-marquee');
  const marqueePrev = document.querySelector('[data-marquee-prev]');
  const marqueeNext = document.querySelector('[data-marquee-next]');

  // distance (px) from the start of item[0] to the start of its clone —
  // this is exactly one full loop, however wide the row actually renders
  const setWidth = track.children[originalItems.length].offsetLeft;
  // distance between two neighboring circles, for a single manual "step"
  const itemStep = track.children[1].offsetLeft - track.children[0].offsetLeft;

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = 26; // px per second

  let offset = 0;
  let paused = false;
  let manualAnimating = false;
  let resumeTimer = null;
  let manualTimer = null;
  let lastTs = null;

  function normalize(){
    while (offset <= -setWidth) offset += setWidth;
    while (offset > 0) offset -= setWidth;
  }

  function tick(ts){
    if (lastTs === null) lastTs = ts;
    const dt = (ts - lastTs) / 1000;
    lastTs = ts;

    if (!paused && !manualAnimating && !reduceMotion){
      offset -= SPEED * dt;
      normalize();
      track.style.transform = `translateX(${offset}px)`;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function manualStep(direction){
    // direction: 1 = next (moves left), -1 = previous (moves right)
    manualAnimating = true;
    offset -= direction * itemStep;
    normalize();
    track.classList.add('story-track-transition');
    track.style.transform = `translateX(${offset}px)`;

    clearTimeout(manualTimer);
    manualTimer = setTimeout(() => {
      track.classList.remove('story-track-transition');
      manualAnimating = false;
    }, 450);

    paused = true;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => { paused = false; }, 1800);
  }

  marqueePrev.addEventListener('click', () => manualStep(-1));
  marqueeNext.addEventListener('click', () => manualStep(1));

  const pause = () => { paused = true; };
  const resume = () => { paused = false; };
  marquee.addEventListener('mouseenter', pause);
  marquee.addEventListener('mouseleave', resume);
  marquee.addEventListener('touchstart', pause, { passive: true });
  marquee.addEventListener('touchend', () => setTimeout(resume, 1500), { passive: true });

  // ---- modal controls ----
  closeBtn.addEventListener('click', closeModal);
  prevBtn.addEventListener('click', goPrev);
  nextBtn.addEventListener('click', goNext);

  // re-fit the card if the window/orientation changes while it's open
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (overlay.hidden) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(sizeStoryModal, 120);
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (overlay.hidden) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowRight') goNext();
    if (e.key === 'ArrowLeft') goPrev();
  });

  // mouse-wheel: scroll down/right for next, up/left for previous
  let wheelLocked = false;
  overlay.addEventListener('wheel', (e) => {
    if (overlay.hidden || wheelLocked) return;
    const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(delta) < 12) return;
    e.preventDefault();
    wheelLocked = true;
    if (delta > 0) goNext(); else goPrev();
    setTimeout(() => { wheelLocked = false; }, 500);
  }, { passive: false });

  // touch swipe: left = next, right = previous
  let touchStartX = 0;
  frame.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  frame.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) < 40) return;
    if (dx < 0) goNext(); else goPrev();
  }, { passive: true });
}

/* ============================================================
   Media section — click a track or video to open a YouTube modal
   ============================================================ */
function initMediaModal(){
  const overlay = document.querySelector('[data-video-modal-overlay]');
  if (!overlay) return;

  const closeBtn = overlay.querySelector('[data-video-modal-close]');
  const titleEl = overlay.querySelector('[data-video-modal-title]');
  const iframe = overlay.querySelector('[data-video-modal-iframe]');

  const triggers = document.querySelectorAll('.media-modal-trigger');

  function openModal(trigger){
    const videoId = trigger.dataset.youtube;
    if (!videoId) return;

    titleEl.textContent = trigger.dataset.title || '';
    iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;

    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }

  function closeModal(){
    overlay.hidden = true;
    iframe.src = ''; // stop playback
    document.body.style.overflow = '';
  }

  triggers.forEach(trigger => {
    trigger.addEventListener('click', () => openModal(trigger));
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' '){
        e.preventDefault();
        openModal(trigger);
      }
    });
  });

  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.hidden) closeModal();
  });
}

/* ============================================================
   Media section — Music / Videos in-page tabs
   ============================================================ */
function initMediaTabs(){
  const tabs = document.querySelectorAll('[data-media-tab]');
  const panels = document.querySelectorAll('[data-media-panel]');
  if (!tabs.length) return;

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.mediaTab;

      tabs.forEach(t => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      panels.forEach(panel => {
        panel.hidden = panel.dataset.mediaPanel !== target;
      });
    });
  });
}

/* ============================================================
   Scroll spy — highlights the active link in sidebar + bottom nav
   ============================================================ */
function initScrollSpy(){
  const sections = document.querySelectorAll('main .section, main .hero');
  const navLinks = document.querySelectorAll('.nav-link');
  if (!sections.length || !navLinks.length) return;

  const sectionIds = ['sadimba', 'hongera', 'media'];
  const targets = sectionIds
    .map(id => document.getElementById(id))
    .filter(Boolean);

  function setActive(id){
    navLinks.forEach(link => {
      link.classList.toggle('active', link.dataset.target === id);
    });
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting){
        setActive(entry.target.id);
      }
    });
  }, { rootMargin: '-40% 0px -50% 0px', threshold: 0 });

  targets.forEach(section => observer.observe(section));

  navLinks.forEach(link => {
    link.addEventListener('click', () => setActive(link.dataset.target));
  });
}