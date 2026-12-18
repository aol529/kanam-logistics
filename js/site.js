/* The public site: header, footer and WhatsApp button on every page, the
   company details ([data-s] elements), the rice products, the projects,
   the sister companies (companies.html, shown once each is switched on in
   the portal) and the order / quote form. Content comes from Supabase when it is
   connected (js/config.js), otherwise from the defaults in js/data.js. */
(function(){
  const D = window.KANAM_DEFAULTS;
  const cfg = window.KANAM_CONFIG || {};
  const connected = !!(cfg.supabaseUrl && !/YOUR-/.test(cfg.supabaseUrl + cfg.supabaseAnonKey));
  // The site only reads content and sends the form, so it talks to Supabase's
  // REST API with plain fetch instead of loading the supabase-js library.
  const db = connected ? cfg.supabaseUrl.replace(/\/+$/, '') : null;
  const api = (path, opts = {}) => fetch(`${db}/rest/v1/${path}`, Object.assign({}, opts, {
    headers: Object.assign({ apikey: cfg.supabaseAnonKey, 'Content-Type': 'application/json' }, opts.headers)
  })).then(async res => {
    if (res.ok) return res.status === 204 || res.status === 201 ? null : res.json();
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `HTTP ${res.status}`);
  });

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const isPlaceholder = v => /\[[^\]]+\]/.test(String(v || ''));
  const money = n => n == null || n === '' ? '' : 'KES ' + Number(n).toLocaleString('en-KE');
  // Placeholder text shows highlighted, so missing details are easy to spot.
  const show = v => isPlaceholder(v) ? `<span class="ph">${esc(v)}</span>` : esc(v);
  const digits = v => String(v || '').replace(/\D/g, '');

  let S = Object.assign({}, D.settings);
  let products = db ? [] : D.products.slice();
  let projects = db ? [] : D.projects.slice();
  let equipment = db ? [] : (D.equipment || []).slice();
  let faqs = (D.faqs || []).slice(), testimonials = [], team = [], posts = [];
  let companies = [];               // published companies, Kanam first; empty before sql/07-companies.sql
  const sisters = () => companies.filter(c => c.id !== 'kanam');
  let C = {};                       // edited page text from the CMS, by data-c key
  let loaded = !db;                 // false until Supabase has answered
  const md = s => window.KanamMD ? KanamMD.render(s) : esc(s);
  const fmtDate = iso => iso ? new Date(iso).toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  const imgUrl = path => path && db ? `${db}/storage/v1/object/public/site/${path}` : '';
  const productName = p => p.name + (p.size_kg ? ` – ${Number(p.size_kg)} kg` : '');

  function waLink(text){
    const n = digits(S.whatsapp);
    return n.length >= 9 && !isPlaceholder(S.whatsapp) ? `https://wa.me/${n}${text ? '?text=' + encodeURIComponent(text) : ''}` : '';
  }

  /* ------------------------------ Layout ------------------------------ */
  const PAGES = [
    ['index.html', 'Home'], ['about.html', 'About'], ['services.html', 'Services'],
    ['rice.html', 'Pishori Rice'], ['projects.html', 'Projects'], ['news.html', 'News'], ['contact.html', 'Contact']
  ];
  const here = document.body.dataset.page || 'index.html';

  function layout(){
    const nav = PAGES.map(([href, label]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ''}>${label}</a>`).join('');
    document.body.insertAdjacentHTML('afterbegin', `
      <a class="skip" href="#main">Skip to content</a>
      <header class="site-header">
        <div class="wrap header-row">
          <a class="brand" href="index.html" aria-label="Kanam Logistics, home">
            <img src="img/logo.svg" alt="" width="40" height="40">
            <span><b>Kanam</b> Logistics<small>Limited</small></span>
          </a>
          <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
          <nav id="site-nav" class="site-nav" aria-label="Main">${nav}<a href="companies.html" data-group-link hidden${here === 'companies.html' ? ' aria-current="page"' : ''}>Our companies</a><a class="btn btn-sm" href="contact.html#quote">Get a quote</a></nav>
        </div>
      </header>`);
    document.body.insertAdjacentHTML('beforeend', `
      <footer class="site-footer">
        <div class="wrap footer-grid">
          <div>
            <a class="brand brand-light" href="index.html"><img src="img/logo.svg" alt="" width="36" height="36"><span><b>Kanam</b> Logistics<small>Limited</small></span></a>
            <p data-s="tagline"></p>
          </div>
          <div>
            <h3>Company</h3>
            <ul>${PAGES.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul>
            <div data-group-link hidden><h3 style="margin-top:18px">Our companies</h3><ul data-company-links></ul></div>
          </div>
          <div>
            <h3>Contact</h3>
            <ul>
              <li><a data-tel data-s="phone"></a></li>
              <li><a data-mail data-s="email"></a></li>
              <li data-s="location"></li>
              <li data-s="postal"></li>
              <li data-s="hours"></li>
            </ul>
          </div>
          <div>
            <h3>Registered</h3>
            <ul>
              <li>Reg. no. <span data-s="reg_no"></span></li>
              <li>KRA PIN <span data-s="kra_pin"></span></li>
              <li>Since <span data-s="year_registered"></span></li>
            </ul>
          </div>
        </div>
        <div class="wrap footer-bottom">
          <span>© ${new Date().getFullYear()} Kanam Logistics Limited</span>
          <a href="portal/">Staff portal</a>
        </div>
      </footer>
      <a class="wa-float" data-wa aria-label="Chat on WhatsApp" target="_blank" rel="noopener" hidden>
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.6c-2 0-4-.5-5.7-1.6l-.4-.2-3.9 1 1-3.8-.3-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2 .9 2.8.9 3.8.8a3.3 3.3 0 0 0 2.2-1.5 2.7 2.7 0 0 0 .2-1.5c-.1-.2-.3-.3-.6-.4z"/></svg>
      </a>`);
    const btn = $('.menu-btn');
    btn.onclick = () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      $('#site-nav').classList.toggle('open', open);
    };
  }

  /* ------------------------------ Content ------------------------------ */
  // One request (site_data, sql/10-site-data.sql) for everything; before that
  // SQL is run, the tables are read one by one as before.
  const TABLES = {
    settings: 'settings?select=key,value',
    content: 'content?select=key,value',
    products: 'products?select=*&published=eq.true&order=sort,size_kg',
    projects: 'projects?select=*&published=eq.true&order=sort,created_at.desc',
    faqs: 'faqs?select=*&published=eq.true&order=sort',
    testimonials: 'testimonials?select=*&published=eq.true&order=sort',
    team: 'team?select=*&published=eq.true&order=sort',
    equipment: 'equipment?select=*&published=eq.true&order=sort,name',
    companies: 'companies?select=*&published=eq.true&order=sort,name'
  };
  async function fetchContent(withPosts){
    try {
      return await api('rpc/site_data', { method: 'POST', body: JSON.stringify({ p_posts: withPosts }) });
    } catch (err){
      if (!/site_data|function|404/i.test(err.message)) throw err;
    }
    const q = Object.assign({}, TABLES, withPosts ? { posts: 'posts?select=id,slug,title,excerpt,body,cover_path,published_at,author_name&status=eq.published'
      + `&published_at=lte.${encodeURIComponent(new Date().toISOString())}&order=published_at.desc&limit=100` } : {});
    const keys = Object.keys(q);
    // A table that isn't there yet (older SQL) comes back null: the defaults stand in.
    const rows = await Promise.all(keys.map(k => api(q[k]).catch(err => { console.warn('Kanam: using default content –', err.message); return null; })));
    return Object.fromEntries(keys.map((k, i) => [k, rows[i]]));
  }
  function applyData(d){
    if (d.settings) d.settings.forEach(r => { if (r.value) S[r.key] = r.value; });
    products = Array.isArray(d.products) ? d.products : [];
    projects = Array.isArray(d.projects) ? d.projects : [];
    if (d.content) d.content.forEach(r => { C[r.key] = r.value; });
    if (d.faqs && d.faqs.length) faqs = d.faqs;
    if (d.testimonials) testimonials = d.testimonials;
    if (d.team) team = d.team;
    if (d.posts) posts = d.posts;
    equipment = Array.isArray(d.equipment) ? d.equipment.filter(m=>m.name && !isPlaceholder(m.name)) : [];
    if (d.companies) companies = d.companies;
  }

  // The last content this browser loaded is shown straight away, then
  // refreshed in the background, so pages don't flash the default text first.
  const CACHE = 'kanam_site_v1';
  const cacheKey = withPosts => CACHE + (withPosts ? '_news' : '');
  function cached(withPosts){
    try { return JSON.parse(localStorage.getItem(cacheKey(withPosts)) || 'null'); } catch (e){ return null; }
  }
  async function load(){
    if (!db) return false;
    const withPosts = !!document.querySelector('[data-news]');
    const d = await fetchContent(withPosts);
    const json = JSON.stringify(d);
    let same = false;
    try {
      same = localStorage.getItem(cacheKey(withPosts)) === json;
      localStorage.setItem(cacheKey(withPosts), json);
    } catch (e){}
    applyData(d);
    return !same;
  }

  // Page text edited in the portal replaces the text written in the HTML.
  function applyContent(){
    $$('[data-c]').forEach(el => {
      if (!('orig' in el.dataset)) el.dataset.orig = el.innerHTML;
      const v = C[el.dataset.c];
      el.innerHTML = v != null && v !== '' ? esc(v).replace(/\n/g, '<br>') : el.dataset.orig;
    });
    const t = C[here.replace('.html', '') + '.meta.title'], d = C[here.replace('.html', '') + '.meta.description'];
    if (t) document.title = t;
    if (d){ const m = document.querySelector('meta[name=description]'); if (m) m.content = d; }
  }

  function fill(){
    $$('[data-s]').forEach(el => { const value = S[el.dataset.s];
      if (el.closest('footer') || (['about.html','services.html','index.html'].includes(here) && el.closest('main'))) {
        const missing = value == null || value === '' || isPlaceholder(value);
        (el.closest('.stat,li') || el).hidden = missing;
        el.textContent = missing ? '' : value;
      } else if(here==='rice.html' && isPlaceholder(value) && ['payment','delivery_areas'].includes(el.dataset.s)){
        el.textContent=el.dataset.s==='payment'?'we’ll confirm the options by phone':'areas confirmed by phone';
      } else {
        if(here==='rice.html' && ['payment','delivery_areas'].includes(el.dataset.s)) el.closest('p').hidden=false;
        el.innerHTML = show(value);
      } });
    for(const marker of $$('[data-s="reg_no"]')){
      const list=marker.closest('ul');
      if(list) list.parentElement.hidden=!list.querySelector('li:not([hidden])');
    }
    $$('[data-tel]').forEach(el => { if (!isPlaceholder(S.phone)) el.href = 'tel:' + S.phone.replace(/[^\d+]/g, ''); });
    $$('[data-mail]').forEach(el => { if (!isPlaceholder(S.email)) el.href = 'mailto:' + S.email; });
    const wa = waLink('Hello Kanam Logistics, ');
    $$('[data-wa]').forEach(el => { if (wa){ el.href = wa; el.hidden = false; } else if (!el.classList.contains('wa-float')) el.hidden = true; });
  }

  function productCard(p, compact){
    const img = imgUrl(p.image_path);
    return `
      <article class="product${p.in_stock === false ? ' out' : ''}">
        <div class="product-img">${img ? `<img src="${esc(img)}" alt="${esc(productName(p))}" loading="lazy">`
          : `<div class="bag" aria-hidden="true"><span>${Number(p.size_kg) || ''}<small>kg</small></span></div>`}</div>
        <div class="product-body">
          <h3>${esc(productName(p))}</h3>
          ${compact ? '' : `<p>${esc(p.description || '')}</p>`}
          <p class="price">${p.price ? money(p.price) : 'Call for price'}${p.size_kg && p.price ? `<small> · ${money(Math.round(p.price / p.size_kg))}/kg</small>` : ''}</p>
          ${p.in_stock === false ? '<p class="stock">Out of stock</p>'
            : `<a class="btn btn-sm" href="${compact ? 'rice.html?product=' + encodeURIComponent(productName(p)) : ''}#order" data-order="${esc(productName(p))}">Order</a>`}
        </div>
      </article>`;
  }

  function renderProducts(){
    $$('[data-products]').forEach(box => {
      const compact = box.dataset.products === 'compact';
      box.innerHTML = products.map(p => productCard(p, compact)).join('') ||
        (!loaded ? '<p>Checking availability…</p>' : '<p><a href="contact.html#quote">Contact us for current rice availability</a></p>');
    });
    $$('[data-order]').forEach(a => a.addEventListener('click', () => {
      const sel = $('#quote-form [name=product]');
      if (sel){ sel.value = a.dataset.order; const k = $('#quote-form [name=kind]'); if (k) k.value = 'Rice order'; toggleKind(); }
    }));
  }

  const HIRE_STATUS = { available: 'Available', on_hire: 'On hire – book ahead', coming_soon: 'Coming soon' };
  function equipmentCard(m){
    const img = imgUrl(m.image_path);
    return `
      <article class="machine st-${esc(m.status)}">
        <div class="machine-img${img?'':' no-photo'}">${img ? `<img src="${esc(img)}" alt="${esc(m.name)}" loading="lazy">`
          : ''}
          <span class="machine-status">${HIRE_STATUS[m.status] || ''}</span></div>
        <div class="machine-body">
          <h3>${esc(m.name)}</h3>
          ${m.description && !isPlaceholder(m.description) ? `<p>${esc(m.description)}</p>` : ''}
          <p class="price">${m.rate ? `${money(m.rate)} <small>${esc(m.rate_unit || '')}</small>` : 'Call for rates'}</p>
          ${m.terms && !isPlaceholder(m.terms) ? `<details open><summary>Hire terms</summary><p class="terms">${esc(m.terms)}</p></details>` : ''}
          <a class="btn btn-sm" href="contact.html?kind=Machinery%20hire&machine=${encodeURIComponent(m.name)}#quote">${m.status === 'coming_soon' ? 'Register interest' : m.status==='on_hire'?'Ask about future dates':'Request a hire quote'}</a>
        </div>
      </article>`;
  }
  function renderEquipment(){
    $$('[data-equipment]').forEach(box => { box.innerHTML = equipment.map(equipmentCard).join('') || `<p class="muted">${loaded?'Contact us to check equipment availability.':'Checking availability…'}</p>`; });
  }

  function projectCard(p){
    const img = imgUrl(p.image_path);
    const target = p.category === 'Rice trading' ? 'rice.html' : 'contact.html?kind='+encodeURIComponent(p.category)+'#quote';
    return `
      <article class="project" data-cat="${esc(p.category)}">
        ${img ? `<a class="project-img" href="${esc(img)}" target="_blank" rel="noopener"><img src="${esc(img)}" alt="View full photo of ${esc(p.title)}" loading="lazy"></a>` : ''}
        <div class="project-body">
          <span class="tag">${esc(p.category)}</span>${p.company && p.company !== 'kanam' && companies.some(c => c.id === p.company) ? ` <span class="tag tag-co">${esc(coShort(p.company))}</span>` : ''}
          <h3>${show(p.title)}</h3>
          <p class="meta">${[p.client, p.location, p.year].filter(Boolean).map(show).join(' · ')}</p>
          <p>${show(p.description)}</p>
          ${here==='projects.html' ? `<a class="project-action" href="${esc(target)}">${p.category==='Rice trading'?'Shop rice':'Request a similar project'} →</a>` : ''}
        </div>
      </article>`;
  }

  function renderProjects(){
    $$('[data-projects]').forEach(box => {
      const home = here === 'index.html';
      const visible = projects.filter(p => p.title && ![p.title,p.location,p.year,p.client,p.description,p.category].some(isPlaceholder));
      if (home) box.closest('section').hidden = !visible.length;
      const limit = Number(box.dataset.projects) || visible.length;
      box.innerHTML = visible.slice(0, limit).map(projectCard).join('') || (loaded ? '<p class="muted">No published projects yet.</p>' : '');
    });
    const chips = $('#project-filter');
    if (chips){
      if (!$('#project-search')){
        chips.insertAdjacentHTML('beforebegin','<label class="project-search">Find a project<input id="project-search" type="search" placeholder="Search by project, client, location or year"></label>');
        chips.insertAdjacentHTML('afterend','<p id="project-count" role="status"></p>');
      }
      const search=$('#project-search');
      function filter(){
        const cat=chips.querySelector('[aria-pressed="true"]').dataset.cat;
        const words=search.value.toLowerCase().trim().split(/\s+/);
        let count=0;
        $$('[data-projects] .project').forEach(card=>{
          const text=card.querySelector('.project-body').textContent.toLowerCase();
          card.hidden=(cat!=='all' && card.dataset.cat!==cat) || !words.every(word=>text.includes(word));
          if(!card.hidden) count++;
        });
        $('#project-count').textContent=count ? count+' project'+(count===1?'':'s') : !loaded?'Loading projects…':!$('[data-projects] .project')?'':'No matches. Try another category or clear the search.';
      }
      chips.onclick=e=>{
        const b=e.target.closest('button');
        if(!b) return;
        chips.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
        filter();
      };
      search.oninput=filter;
      filter();
    }
  }

  /* ------------------------------ The group ------------------------------ */
  const coShort = id => { const c = companies.find(x => x.id === id); return c ? c.short_name || c.name : ''; };
  // What a company's "Get a quote" asks for.
  const CO_KIND = { glassmart: 'Hardware & glass', techpride: 'Road works' };
  const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
  const initials = c => (c.short_name || c.name).split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const coLogo = c => { const img = imgUrl(c.logo_path); return img ? `<img src="${esc(img)}" alt="" loading="lazy">` : `<span>${esc(initials(c))}</span>`; };

  function companyCard(c){
    const kanam = c.id === 'kanam';
    return `
      <article class="co-card">
        <div class="co-logo">${kanam ? '<img src="img/logo.svg" alt="">' : coLogo(c)}</div>
        <div>
          <h3>${esc(kanam ? S.company : c.name)}</h3>
          <p>${show(c.what)}</p>
          <a class="more" href="${kanam ? 'about.html' : 'companies.html?c=' + encodeURIComponent(c.id)}">${kanam ? 'About Kanam' : 'Find out more'} →</a>
        </div>
      </article>`;
  }

  function renderCompanies(){
    const any = sisters().length > 0;
    $$('[data-group-link]').forEach(el => { el.hidden = !any; });
    $$('[data-company-links]').forEach(ul => { ul.innerHTML = sisters().map(c => `<li><a href="companies.html?c=${encodeURIComponent(c.id)}">${esc(c.short_name || c.name)}</a></li>`).join(''); });
    $$('[data-companies]').forEach(box => {
      box.innerHTML = any ? companies.map(companyCard).join('') : '';
      showSection(box, any);
    });
    const page = $('#company');
    if (!page) return;
    const want = new URLSearchParams(location.search).get('c');
    const listing = $('#companies-listing'), wrap = page.closest('section');
    if (!want){ wrap.hidden = true; if (listing) listing.hidden = false; return; }
    if (listing) listing.hidden = true;
    wrap.hidden = false;
    const c = sisters().find(x => x.id === want);
    if (!c){ page.innerHTML = !loaded ? '<p class="muted">Loading…</p>' : '<h1>Company not found</h1><p><a href="companies.html">← Our companies</a></p>'; return; }
    document.title = c.name + ' – a Kanam Logistics company';
    const phone = c.phone || S.phone, email = c.email || S.email;
    const mine = projects.filter(p => p.company === c.id);
    const reg = [c.reg_no && 'Reg. no. ' + c.reg_no, c.kra_pin && 'KRA PIN ' + c.kra_pin, c.year_registered && 'Since ' + c.year_registered].filter(Boolean);
    page.innerHTML = `
      <p><a href="companies.html">← Our companies</a></p>
      <div class="co-head">
        <div class="co-logo co-logo-lg">${coLogo(c)}</div>
        <div><span class="eyebrow">A Kanam Logistics company</span><h1>${esc(c.name)}</h1><p class="lead">${show(c.what)}</p></div>
      </div>
      <div class="grid grid-2 co-body">
        <div>
          ${c.about ? `<h2>About</h2>${lines(c.about).map(t => `<p>${show(t)}</p>`).join('')}` : ''}
          ${lines(c.services).length ? `<h2>What we do</h2><ul class="ticks">${lines(c.services).map(t => `<li>${show(t)}</li>`).join('')}</ul>` : ''}
          <p class="hero-actions"><a class="btn" href="contact.html?company=${encodeURIComponent(c.id)}${CO_KIND[c.id] ? '&kind=' + encodeURIComponent(CO_KIND[c.id]) : ''}#quote">Get a quote</a></p>
        </div>
        <aside class="card co-contact">
          <h3>Contact</h3>
          <ul>
            ${phone ? `<li><a href="${isPlaceholder(phone) ? '#' : 'tel:' + esc(phone.replace(/[^\d+]/g, ''))}">${show(phone)}</a></li>` : ''}
            ${email ? `<li><a href="${isPlaceholder(email) ? '#' : 'mailto:' + esc(email)}">${show(email)}</a></li>` : ''}
            ${c.location ? `<li>${show(c.location)}</li>` : ''}
            ${c.postal ? `<li>${show(c.postal)}</li>` : ''}
            ${c.hours ? `<li>${show(c.hours)}</li>` : ''}
          </ul>
          ${reg.length ? `<h3>Registered</h3><ul>${reg.map(t => `<li>${show(t)}</li>`).join('')}</ul>` : ''}
        </aside>
      </div>
      ${mine.length ? `<h2 style="margin-top:40px">Projects</h2><div class="projects co-projects">${mine.map(projectCard).join('')}</div>` : ''}`;
  }

  /* ------------------------------ FAQs, testimonials, team, news ------------------------------ */
  // Sections marked data-hide-empty disappear when their list is empty.
  function showSection(box, has){ const s = box.closest('[data-hide-empty]'); if (s) s.hidden = !has; }

  function renderFaqs(){
    $$('[data-faqs]').forEach(box => {
      const topic = box.dataset.faqs;
      const list = faqs.filter(f => (!topic || f.topic === topic) && !isPlaceholder(f.answer) && !isPlaceholder(f.question));
      box.innerHTML = list.map(f => `
        <details class="faq">
          <summary>${show(f.question)}</summary>
          <div class="faq-a">${md(f.answer).replace(/\[([^\]<]+)\]/g, '<span class="ph">[$1]</span>')}</div>
        </details>`).join('');
      showSection(box, list.length);
    });
  }

  function renderTestimonials(){
    $$('[data-testimonials]').forEach(box => {
      box.innerHTML = testimonials.map(t => {
        const img = imgUrl(t.photo_path);
        return `
        <figure class="testimonial">
          ${t.rating ? `<div class="stars" aria-label="${t.rating} out of 5">${'★'.repeat(t.rating)}${'☆'.repeat(5 - t.rating)}</div>` : ''}
          <blockquote>${esc(t.quote)}</blockquote>
          <figcaption>${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : `<span class="avatar">${esc((t.name || '?').trim()[0])}</span>`}
            <span><b>${esc(t.name)}</b>${t.org ? `<small>${esc(t.org)}</small>` : ''}</span></figcaption>
        </figure>`; }).join('');
      showSection(box, testimonials.length);
    });
  }

  function renderTeam(){
    $$('[data-team]').forEach(box => {
      box.innerHTML = team.map(m => {
        const img = imgUrl(m.photo_path);
        return `
        <article class="member">
          <div class="member-img">${img ? `<img src="${esc(img)}" alt="${esc(m.name)}" loading="lazy">` : `<span>${esc((m.name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2))}</span>`}</div>
          <h3>${esc(m.name)}</h3>
          ${m.role ? `<p class="role">${esc(m.role)}</p>` : ''}
          ${m.bio ? `<p>${esc(m.bio)}</p>` : ''}
        </article>`; }).join('');
      showSection(box, team.length);
    });
  }

  function postCard(p){
    const img = imgUrl(p.cover_path);
    return `
      <article class="post-card">
        <a href="news.html?p=${encodeURIComponent(p.slug)}" class="post-img">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : `<span class="img-ph"><span>Kanam Logistics news</span></span>`}</a>
        <div class="post-body">
          <p class="meta">${esc(fmtDate(p.published_at))}</p>
          <h3><a href="news.html?p=${encodeURIComponent(p.slug)}">${esc(p.title)}</a></h3>
          ${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ''}
        </div>
      </article>`;
  }

  function renderNews(){
    const slug = new URLSearchParams(location.search).get('p');
    const article = $('#article');
    $$('[data-news]').forEach(box => {
      const limit = Number(box.dataset.news) || posts.length;
      box.innerHTML = posts.slice(0, limit).map(postCard).join('') || (box.dataset.news ? '' : '<p class="muted">No news yet. Check back soon.</p>');
      showSection(box, posts.length || !box.dataset.news);
    });
    if (!article) return;
    const listing = $('#news-listing'), wrap = article.closest('section') || article;
    if (!slug){ wrap.hidden = true; if (listing) listing.hidden = false; return; }
    const p = posts.find(x => x.slug === slug);
    if (listing) listing.hidden = true;
    wrap.hidden = false;
    if (!p){ article.innerHTML = db && !posts.length && !loaded ? '<p class="muted">Loading…</p>' : '<h1>Post not found</h1><p><a href="news.html">← All news</a></p>'; return; }
    const img = imgUrl(p.cover_path);
    document.title = p.title + ' – Kanam Logistics';
    article.innerHTML = `
      <p><a href="news.html">← All news</a></p>
      <p class="meta">${esc(fmtDate(p.published_at))}${p.author_name ? ' · ' + esc(p.author_name) : ''}</p>
      <h1>${esc(p.title)}</h1>
      ${img ? `<img class="post-cover" src="${esc(img)}" alt="">` : ''}
      <div class="prose">${md(p.body)}</div>`;
  }

  /* ------------------------------ Quote / order form ------------------------------ */
  function basket(f){
    const item = products.find(p => p.in_stock !== false && productName(p) === f.product.value);
    const count = Number(f.quantity.value);
    if (!item || !Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(Math.round(item.price*100)*count)) return null;
    const kg = Number(item.size_kg)*count;
    const subtotal = item.price > 0 ? money(Math.round(item.price*100)*count/100) : 'Price to confirm';
    const summary = [count + (count === 1 ? ' bag' : ' bags'), kg > 0 ? Number(kg.toFixed(3))+' kg' : '', subtotal].filter(Boolean).join(' · ');
    return {summary, subtotal};
  }

  function initShop(f){
    if (f.querySelector('.shop-panel')) return;
    const q = f.quantity;
    q.type='number'; q.min='1'; q.step='1'; q.defaultValue='1'; q.value='1';
    const label=q.closest('label');
    label.htmlFor=q.id='bag-count';
    const wrap=document.createElement('div');
    label.before(wrap);
    wrap.append(label);
    wrap.insertAdjacentHTML('beforeend','<div class="bag-count"><button type="button" aria-label="Remove a bag">−</button><button type="button" aria-label="Add a bag">+</button></div>');
    const controls=wrap.lastElementChild;
    controls.firstElementChild.after(q);
    controls.firstElementChild.onclick=()=>{q.stepDown(); updateShop(f);};
    controls.lastElementChild.onclick=()=>{q.stepUp(); updateShop(f);};
    f.querySelector('.rice-only').insertAdjacentHTML('afterend',`
      <div class="shop-panel rice-only">
        <label>How would you like to receive it?
          <select name="fulfilment"><option>Delivery</option><option>Collection</option></select>
        </label>
        <label>Delivery area or landmark<input name="destination" maxlength="180" placeholder="Town and nearest landmark"></label>
        <div class="bag-summary" aria-live="polite"><strong></strong><span></span><small></small></div>
      </div>`);
    f.addEventListener('input',()=>{
      if (!f.dataset.sending) $('#quote-status').textContent='';
      updateShop(f);
    });
    f.addEventListener('change',()=>updateShop(f));
  }

  function updateShop(f){
    const rice=f.kind.value==='Rice order';
    const delivery=rice && f.fulfilment.value==='Delivery';
    f.product.required=f.quantity.required=rice;
    f.quantity.disabled=!rice;
    f.destination.required=delivery;
    f.destination.closest('label').hidden=!delivery;
    f.destination.setCustomValidity(delivery && !f.destination.value.trim() ? 'Enter your delivery area.' : '');
    f.querySelector('.bag-count button').disabled=Number(f.quantity.value)<=1;
    const button=f.querySelector('[type=submit]');
    if(rice) button.textContent='Send order request'; else if(!f.jobSite || f.querySelector('.brief').hidden) button.textContent='Send enquiry';
    if (!rice) return;
    const bill=basket(f), box=f.querySelector('.bag-summary');
    box.querySelector('strong').textContent=f.product.value || (products.some(p=>p.in_stock!==false)?'Choose your bag size':'No bags available to order');
    box.querySelector('span').textContent=bill?bill.summary:'';
    box.querySelector('small').textContent=delivery?'Delivery is extra if applicable. We’ll call to confirm the final price and timing.':'We’ll call to confirm the price, collection point and time.';
  }

  function serviceGuide(){
    if(here!=='services.html') return;
    $('.page-hero .wrap').insertAdjacentHTML('beforeend','<nav class="service-links" aria-label="Jump to service"><a href="#supplies">Supplies</a><a href="#rice">Rice</a><a href="#roads">Road works</a><a href="#hire">Machinery hire</a></nav>');
    const guides=[
      ['supplies','Supply quote','List the goods, quantities, delivery location and deadline.','contact.html?kind=Supplies%20%26%20delivery#quote','Send your requirements'],
      ['rice','Rice orders','Compare bag sizes and prices. Choose delivery or collection.','rice.html','View available bags'],
      ['roads','Road maintenance','Tell us the road name, approximate length, site conditions and work required.','contact.html?kind=Road%20works#quote','Describe your project']
    ];
    guides.forEach(([id,title,body,url,label],i)=>{
      const slot=$('#'+id+' .service-img .img-ph');
      if(slot) slot.outerHTML=`<aside class="service-guide"><span>0${i+1}</span><h3>${title}</h3><p>${body}</p><a href="${url}">${label} →</a></aside>`;
    });
  }

  function initBrief(f){
    if(!f.machine || f.jobSite) return;
    f.querySelector('.hire-only').insertAdjacentHTML('afterend',`
      <div class="brief" hidden>
        <strong></strong><p></p>
        <label>Job or delivery location<input name="jobSite" maxlength="160" placeholder="Town, road or landmark"></label>
        <label>Preferred date (optional)<input type="date" name="jobDate"></label>
        <label><span></span><input name="jobScope" maxlength="240"></label>
      </div>`);
    f.machine.onchange=()=>{f.dataset.machineTouched='1';toggleKind();};
    f.kind.addEventListener('change',()=>{f.dataset.machineTouched='1';});
  }

  function toggleKind(){
    const f = $('#quote-form');
    if (!f) return;
    updateShop(f);
    const brief=f.querySelector('.brief');
    if(f.jobSite && brief){
      const kind=f.kind.value;
      const hire=kind==='Machinery hire';
      const m=hire && equipment.find(item=>item.name===f.machine.value);
      brief.hidden=!['Machinery hire','Road works','Supplies & delivery'].includes(kind);
      brief.querySelector('strong').textContent=m ? m.name+' · '+HIRE_STATUS[m.status] : kind;
      brief.querySelector('p').textContent=m ? (m.rate?money(m.rate)+' '+(m.rate_unit||''):'Rate on request')+' · '+(m.status==='coming_soon'?'Interest only. No booking yet.':'Dates and total subject to confirmation.') : 'Share what you know so we can prepare a quote.';
      brief.querySelector('label span').textContent=hire?'Work required':kind==='Road works'?'Road name, length and work required':'Goods and quantities';
      f.machine.required=hire && equipment.length>0;
      f.querySelector('[type=submit]').textContent=brief.hidden?f.querySelector('[type=submit]').textContent:m?.status==='coming_soon'?'Register interest':'Request a quote';
    }
    const rice = f.kind.value === 'Rice order', hire = f.kind.value === 'Machinery hire';
    f.querySelectorAll('.rice-only').forEach(el => { el.hidden = !rice; });
    f.querySelectorAll('.hire-only').forEach(el => { el.hidden = !hire; });
  }

  function form(){
    const f = $('#quote-form');
    if (!f) return;
    const previous=f.product.value, previousMachine=f.machine?.value;
    const initial=!f.dataset.initialized;
    initShop(f);
    initBrief(f);
    f.dataset.initialized='1';
    f.product.innerHTML = '<option value="">Choose a bag size</option>' +
      products.filter(p => p.in_stock !== false).map(p => `<option>${esc(productName(p))}</option>`).join('');
    // "Hardware & glass" goes to Nyamasaria Glassmart, so it is offered only once that company is on the site.
    const hw = [...f.kind.options].find(o => o.value === 'Hardware & glass');
    if (hw) hw.hidden = hw.disabled = !companies.some(c => c.id === 'glassmart');
    if (f.machine) f.machine.innerHTML = '<option value="">Choose a machine</option>' +
      equipment.map(m => `<option>${esc(m.name)}</option>`).join('');
    const params = new URLSearchParams(location.search);
    const want = params.get('kind'), wantProduct = params.get('product'), wantMachine = params.get('machine');
    if (initial && want && [...f.kind.options].some(o => o.value === want && !o.disabled)) f.kind.value = want;
    const wantCo = params.get('company');
    f.dataset.company = companies.some(c => c.id === wantCo) ? wantCo : '';
    if(previous) f.product.value=previous;
    if(previousMachine) f.machine.value=previousMachine;
    if (!previous && wantProduct && (initial || !f.dataset.selected) && [...f.product.options].some(o => o.value === wantProduct)){ f.kind.value = 'Rice order'; f.product.value = wantProduct; }
    if(f.product.value) f.dataset.selected='1';
    if (!f.dataset.machineTouched && wantMachine && f.machine && [...f.machine.options].some(o => o.value === wantMachine)){ f.kind.value = 'Machinery hire'; f.machine.value = wantMachine; }
    f.kind.onchange = toggleKind;
    toggleKind();

    const note = $('#quote-status');
    const message = row => [
      `Hello ${row.company && row.company !== 'kanam' ? coShort(row.company) : 'Kanam Logistics'}, this is ${row.name} (${row.phone}${row.email ? ', ' + row.email : ''}).`,
      row.kind === 'Rice order' ? `I'd like to order: ${row.product || 'rice'}${row.quantity ? ' × ' + row.quantity : ''}.`
        : row.kind === 'Machinery hire' ? `I'd like to hire: ${row.product || 'a machine'}${row.quantity ? ', for ' + row.quantity : ''}.` : `Enquiry: ${row.kind}.`,
      row.message
    ].filter(Boolean).join('\n');

    f.onsubmit = async e => {
      e.preventDefault();
      if (f.website.value) return;          // a bot filled the hidden field
      const row = {
        kind: f.kind.value, name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(),
        product: f.kind.value === 'Rice order' ? f.product.value : f.kind.value === 'Machinery hire' && f.machine ? f.machine.value : '',
        quantity: f.kind.value === 'Rice order' ? f.quantity.value.trim() : f.kind.value === 'Machinery hire' && f.hire_for ? f.hire_for.value.trim() : '',
        message: f.message.value.trim()
      };
      if(f.jobSite && !f.querySelector('.brief').hidden){
        const machine=equipment.find(m=>m.name===row.product);
        row.message=[machine?.status==='coming_soon'?'Register interest':machine?.status==='on_hire'?'Future availability request':'Quote request',
          f.jobSite.value.trim() && 'Location: '+f.jobSite.value.trim(), f.jobDate.value && 'Preferred date: '+f.jobDate.value,
          f.jobScope.value.trim(),row.message].filter(Boolean).join('\n');
        if(row.message.length>3000){note.className='form-status err';note.textContent='Please shorten your notes by '+(row.message.length-3000)+' characters.';return;}
      }
      const rice=row.kind==='Rice order';
      let receipt='';
      if (rice){
        const bill=basket(f);
        if (!bill || (f.fulfilment.value==='Delivery' && !f.destination.value.trim()) || !row.name || row.phone.replace(/\D/g,'').length<7){
          note.className='form-status err';
          note.textContent='Check your bag size, quantity, delivery details, name and phone number.';
          return;
        }
        const method=f.fulfilment.value==='Delivery'?'Delivery to '+f.destination.value.trim():'Collection';
        const ref='KL-'+Array.from(crypto.getRandomValues(new Uint8Array(6)), n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
        receipt=ref+' · '+row.product+' · '+bill.summary+' · '+method;
        row.message=[receipt, row.message].filter(Boolean).join('\n');
        if(row.message.length>3000){
          note.className='form-status err'; note.textContent='Please shorten your order notes by '+(row.message.length-3000)+' characters.'; return;
        }
      }
      // Which company it is for: the one whose page sent them here, else by what they asked for.
      if (companies.length) row.company = f.dataset.company || (row.kind === 'Hardware & glass' ? 'glassmart' : 'kanam');
      const to = row.company && row.company !== 'kanam' ? coShort(row.company) : '';
      const wa = waLink(message(row));
      const waBtn = wa ? ` <a class="btn btn-sm btn-wa" href="${esc(wa)}" target="_blank" rel="noopener">Also send on WhatsApp</a>` : '';
      const button = f.querySelector('[type=submit]');
      note.textContent='';
      note.className = 'form-status';
      if (db){
        if(f.dataset.sending) return;
        f.dataset.sending='1';
        const locked=[...f.querySelectorAll('input:enabled,select:enabled,textarea:enabled,button:enabled')];
        locked.forEach(control=>control.disabled=true);
        button.disabled = true;
        note.textContent='Sending…';
        const error = await api('inquiries', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([row]) }).then(() => null, err => err);
        delete f.dataset.sending;
        locked.forEach(control=>control.disabled=false);
        button.disabled = false;
        if (!error){
          f.reset(); toggleKind();
          if(rice){
            note.classList.add('ok');
            note.innerHTML='<strong>Order request received</strong><br>'+esc(receipt)+'<br>Keep this reference. We’ll call '+esc(row.phone)+' to confirm availability and the final price.';
            note.scrollIntoView({block:'nearest'});
            return;
          }
          note.classList.add('ok');
          note.innerHTML = `Thank you, ${esc(row.name)}. ${to ? esc(to) + ' has' : 'We have'} your ${row.kind === 'Rice order' ? 'order' : 'request'} and will call you on ${esc(row.phone)} soon.${waBtn}`;
          return;
        }
        console.warn('Kanam: inquiry not saved –', error.message);
      }
      if (wa){
        note.classList.add('err');
        note.innerHTML = `Submission unconfirmed. To send your request, open WhatsApp and press Send.${waBtn.replace('Also send on WhatsApp','Open WhatsApp')}`;

      } else {
        note.classList.add('err');
        note.innerHTML = 'Sorry, the form could not be sent right now. Please call us on ' + show(S.phone) + '.';
      }
    };
  }

  /* ------------------------------ Start ------------------------------ */
  function renderAll(){ applyContent(); fill(); renderProducts(); renderEquipment(); renderProjects(); renderCompanies(); renderFaqs(); renderTestimonials(); renderTeam(); renderNews(); form(); }
  layout();
  serviceGuide();
  const saved = db && cached(!!document.querySelector('[data-news]'));
  if (saved){ applyData(saved); loaded = true; }
  renderAll();
  // Redraw only if the content changed since this browser last saw it.
  load().then(changed => { const first = !loaded; loaded = true; if (changed || first) renderAll(); })
        .catch(err => { console.warn('Kanam: using default content –', err.message); if (!loaded){ loaded = true; renderAll(); } });
})();
