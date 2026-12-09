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
