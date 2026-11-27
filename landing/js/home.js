// Home page: quote form, popular-tour tabs and the package, offer and guide carousels (filled from the database).
(() => {
  const $ = s => document.querySelector(s);
  const href = t => '/packages/' + encodeURIComponent(t.slug);

  // ---- hero quote form ----
  const form = $('#heroQuote');
  if (form) form.addEventListener('submit', e => { e.preventDefault(); sendInquiry(form, $('#heroNote'), { source: 'Home page quote form' }); });

  // ---- carousels: arrows and page dots over a scroll-snap track ----
  function carousel(root) {
    const track = root.querySelector('.car__track'), dots = root.querySelector('.car__dots');
    const prev = root.querySelector('.car__btn--prev'), next = root.querySelector('.car__btn--next');
    const gap = () => parseFloat(getComputedStyle(track).columnGap) || 0;
    const width = () => track.clientWidth + gap(); // one page includes the gap that follows it
    const pages = () => Math.max(1, Math.ceil((track.scrollWidth + gap() - 4) / width()));
    const page = () => track.scrollLeft + track.clientWidth >= track.scrollWidth - 4 ? pages() - 1 : Math.round(track.scrollLeft / width());
    const go = i => { const n = pages(); track.scrollTo({ left: ((i + n) % n) * width(), behavior: 'smooth' }); };
    const draw = () => {
      const n = pages(), cur = page();
      prev.hidden = next.hidden = dots.hidden = n < 2;
      if (dots.children.length !== n) dots.innerHTML = Array.from({ length: n }, (_, i) => '<button type="button" aria-label="Page ' + (i + 1) + '"></button>').join('');
      [...dots.children].forEach((d, i) => d.classList.toggle('is-on', i === cur));
    };
    prev.addEventListener('click', () => go(page() - 1));
    next.addEventListener('click', () => go(page() + 1));
    dots.addEventListener('click', e => { const i = [...dots.children].indexOf(e.target); if (i >= 0) go(i); });
    track.addEventListener('scroll', draw, { passive: true });
    addEventListener('resize', draw);
    draw();
    return draw;
  }
  const draws = new Map([...document.querySelectorAll('.car')].map(c => [c.id, carousel(c)]));
  const fill = (id, html) => {
    const el = document.getElementById(id); if (!el) return;
    const track = el.querySelector('.car__track');
    if (html) track.innerHTML = html; // with no data, any cards already in the page stay
    else if (!track.children.length) el.closest('section').hidden = true;
    draws.get(id)();
  };

  // ---- cards ----
  const tier = t => (STYLES.find(([k]) => (t.tags || []).includes(k)) || [])[1] || t.subcategory || CATS_L[t.category] || 'Safari';
  const duration = d => d ? d + (d > 1 ? ' days / ' + (d - 1) + (d > 2 ? ' nights' : ' night') : ' day') : '';
  const step = (label, value) => value ? '<li><small>' + label + '</small>' + esc(value) + '</li>' : '';
  const tourCard = (t, offer) => {
    const stops = String(t.route || '').split('·').map(x => x.trim()).filter(Boolean);
    const price = offer ? offer.price : t.price_from;
    return '<article class="tcard"><a class="tcard__img" href="' + href(t) + '"><img src="' + esc(abs(t.image)) + '" alt="" loading="lazy">' +
      (offer && offer.percent ? '<span class="tag">' + offer.percent + '% off</span>' : '') + '<h3>' + esc(t.title) + '</h3></a>' +
      '<div class="tcard__b"><p class="tcard__tier">' + esc(offer ? offer.label || 'Offer' : tier(t)) + '</p>' +
      '<p class="tcard__price">' + (price ? money(price) : 'On request') + (offer && offer.previous ? ' <s>' + money(offer.previous) + '</s>' : '') + '</p>' +
      '<p class="tcard__per">Per person</p><ul class="tcard__route">' +
      step('Start', stops.length > 1 ? stops[0] : '') + step('You visit', (stops.length > 1 ? stops.slice(1) : stops).join(', ')) + step('Duration', duration(t.days)) +
      '</ul><div class="tcard__btns"><a class="btn btn--line" href="' + href(t) + '">View itinerary</a><a class="btn btn--gold" href="/book?slug=' + encodeURIComponent(t.slug) + '">Enquire now</a></div></div></article>';
  };
  const guideCard = p => {
    const url = '/blogs/' + encodeURIComponent(p.slug);
    return '<article class="gcard"><a href="' + url + '"><img src="' + esc(abs(p.image || '/assets/img/serengeti-04.webp')) + '" alt="" loading="lazy"></a><div><small>' + esc(p.author ? 'By ' + p.author : 'Safari guide') + '</small><h3><a href="' + url + '">' + esc(p.title) + '</a></h3><a class="gcard__more" href="' + url + '">Read full article</a></div></article>';
  };

  const get = u => fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null);
  Promise.all([get('/api/tours'), get('/api/home')]).then(([tours, home]) => {
    tours = (tours || []).slice().sort((a, b) => (b.featured || 0) - (a.featured || 0));
    const has = (t, tag) => (t.tags || []).includes(tag);
    const safaris = tours.filter(t => t.category === 'safari');
    const kili = tours.filter(t => t.category === 'trekking' && /kilimanjaro/i.test(t.subcategory || t.title));
    const zanzibar = tours.filter(t => has(t, 'zanzibar') || /zanzibar/i.test(t.title));

    fill('car-safari', safaris.slice(0, 9).map(t => tourCard(t)).join(''));
    fill('car-kili', kili.slice(0, 9).map(t => tourCard(t)).join(''));
    fill('car-zanzibar', zanzibar.slice(0, 9).map(t => tourCard(t)).join(''));
    fill('car-offers', ((home && home.offers) || []).map(o => tourCard(Object.assign({}, tours.find(t => t.slug === o.slug), o), o)).join(''));
    fill('car-guides', ((home && home.guides) || []).map(guideCard).join(''));

    // ---- popular tours: tabs on the left, photo panel on the right ----
    const panel = $('#toptour');
    if (!panel) return;
    const lists = { safari: safaris, kilimanjaro: kili, zanzibar, luxury: tours.filter(t => has(t, 'luxury')), midrange: tours.filter(t => has(t, 'midrange')) };
    const tabs = [...document.querySelectorAll('.tabs__nav button')];
    const show = b => {
      tabs.forEach(x => x.setAttribute('aria-selected', x === b));
      panel.querySelector('img').src = b.dataset.img;
      $('#toptour-h').textContent = b.dataset.title;
      $('#toptour-p').textContent = b.dataset.text;
      $('#toptour-all').href = b.dataset.href;
      $('#toptour-list').innerHTML = lists[b.dataset.key].slice(0, 8).map(t => '<li><a href="' + href(t) + '">' + esc(t.title) + '</a></li>').join('');
    };
    tabs.forEach(b => b.addEventListener('click', () => show(b)));
    show(tabs[0]);
  });
})();
