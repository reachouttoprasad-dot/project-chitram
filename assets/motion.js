/* Project Chitram motion: the red dot as a character */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const BR = '<path class="l" d="M23 5H17A15 15 0 0 0 17 35H23"/><path class="r" d="M41 5H47A15 15 0 0 1 47 35H41"/>';

  /* 1. Opening animation (home page, once per visit) */
  const intro = document.body.dataset.intro === 'on';
  let seen = false;
  try { seen = sessionStorage.getItem('pcIntro') === '1'; } catch (e) {}
  if (intro && !reduce && !seen) {
    const o = document.createElement('div');
    o.className = 'pc-intro';
    o.setAttribute('aria-hidden', 'true');
    o.innerHTML = '<div class="m"><svg viewBox="0 0 180 118"><path class="l" d="M70 14H52A45 45 0 0 0 52 104H70"/><path class="r" d="M110 14H128A45 45 0 0 1 128 104H110"/></svg><i></i></div>';
    document.body.appendChild(o);
    setTimeout(() => o.remove(), 2200);
    try { sessionStorage.setItem('pcIntro', '1'); } catch (e) {}
  }

  /* 2. Cursor companion: the dot follows, brackets lock onto anything clickable */
  if (fine && !reduce) {
    const c = document.createElement('div');
    c.className = 'pc-cursor';
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<svg viewBox="0 0 64 40">' + BR + '</svg><i></i>';
    document.body.appendChild(c);
    let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; c.classList.add('on'); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => c.classList.remove('on'));
    document.addEventListener('pointerover', e => c.classList.toggle('lock', !!e.target.closest('a,button,[role=button]')));
    addEventListener('pointerdown', () => c.classList.add('down'));
    addEventListener('pointerup', () => c.classList.remove('down'));
    const tick = () => {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2;
      c.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      requestAnimationFrame(tick);
    };
    tick();
  }

  /* 3. Dot counters: light the told stories one by one, then the next one waits */
  document.querySelectorAll('[data-told]').forEach(g => {
    const told = parseInt(g.dataset.told, 10) || 0;
    const dots = g.querySelectorAll('i');
    const light = () => {
      if (reduce) {
        dots.forEach((d, i) => d.classList.toggle('on', i < told));
        if (dots[told]) dots[told].classList.add('next');
        return;
      }
      dots.forEach((d, i) => {
        if (i < told) setTimeout(() => d.classList.add('on'), 250 + i * 55);
      });
      setTimeout(() => { if (dots[told]) dots[told].classList.add('next'); }, 350 + told * 55);
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => {
        if (es[0].isIntersecting) { light(); io.disconnect(); }
      }, { threshold: 0.3 });
      io.observe(g);
    } else light();
  });

  /* 4. Section labels: a dot rolls in beside each one */
  const tags = document.querySelectorAll('.pc-tag');
  if ('IntersectionObserver' in window) {
    const io2 = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('pc-on'); io2.unobserve(e.target); }
    }), { threshold: 0.6 });
    tags.forEach(t => io2.observe(t));
  } else tags.forEach(t => t.classList.add('pc-on'));
}

/* Film thumbnails and hero stills: only Vimeo's own sharp frames are shown.
   Each image stays a plain colour until its sharp frame has fully loaded,
   then fades in. Sized to the space it fills (phones get phone-sized files),
   and remembered so repeat visits are instant. */
{
  const st = document.createElement('style');
  st.textContent = 'img[data-vid]{opacity:0;transition:opacity .6s ease}img[data-vid].ready{opacity:1}img[data-vid]:not([src]){visibility:hidden}.bg .still{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}';
  document.head.appendChild(st);
  const steps = [640, 960, 1280, 1920, 2400];
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const store = { get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
                  set(k,v){ try { localStorage.setItem(k,v); } catch(e){} } };
  const sized = (url, w) => url.replace(/-d_\d+(x\d+)?/, '-d_' + w);
  const show = (img, src) => {
    const pre = new Image();
    pre.onload = () => { img.src = src; img.classList.add('ready'); };
    pre.onerror = () => fallback(img);
    pre.src = src;
  };
  const fallback = img => { if (!img.dataset.fb) { img.dataset.fb = 1; show(img, 'https://vumbnail.com/' + img.dataset.vid + '_large.jpg'); } };
  const load = img => {
    /* a tile can widen when filters change, so size to its grid, not the tile */
    const box = img.closest('.grid, .wall') || img;
    const w = steps.find(s => s >= (box.clientWidth || innerWidth) * dpr) || 2400;
    const key = 'pcT' + img.dataset.vid, known = store.get(key);
    if (known) return show(img, sized(known, w));
    fetch('https://vimeo.com/api/oembed.json?width=' + w + '&url=' + encodeURIComponent('https://vimeo.com/' + img.dataset.vid))
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => { if (!d.thumbnail_url) throw 0; store.set(key, d.thumbnail_url); show(img, sized(d.thumbnail_url, w)); })
      .catch(() => fallback(img));
  };
  const imgs = document.querySelectorAll('img[data-vid]');
  imgs.forEach(i => { if (i.hasAttribute('data-eager')) load(i); });
  const lazy = [...imgs].filter(i => !i.hasAttribute('data-eager'));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { io.unobserve(e.target); load(e.target); }
    }), { rootMargin: '700px 0px' });
    lazy.forEach(i => io.observe(i));
  } else lazy.forEach(load);

  /* Background showreels start only after the page has finished loading,
     so the page itself comes up fast; phones get a lighter stream. */
  const vids = document.querySelectorAll('iframe[data-bg-src]');
  const start = () => setTimeout(() => vids.forEach(f => {
    let src = f.dataset.bgSrc;
    if (innerWidth < 761) src += '&quality=540p';
    f.style.opacity = 0; f.style.transition = 'opacity .8s ease';
    f.addEventListener('load', () => setTimeout(() => { f.style.opacity = 1; }, 1500), { once: true });
    f.src = src;
  }), innerWidth < 761 ? 1200 : 200);
  if (vids.length) { if (document.readyState === 'complete') start(); else addEventListener('load', start); }
}
