(() => {
  const d = document, $ = s => d.querySelector(s);
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // thème clair / sombre
  $('#theme').onclick = () => {
    const t = d.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    d.documentElement.dataset.theme = t;
    try { localStorage.theme = t; } catch (e) {}
  };

  // le titre reste lisible sans JS : on découpe en lettres ici
  const lettres = [];
  d.querySelectorAll('[data-kin]').forEach(mot => {
    const txt = mot.textContent.toUpperCase();
    mot.setAttribute('aria-hidden', 'true');
    mot.textContent = '';
    [...txt].forEach(c => {
      const l = d.createElement('span');
      l.className = 'l';
      l.textContent = c;
      mot.append(l);
      lettres.push(l);
    });
  });
  $('#name').setAttribute('aria-label', 'Développeur fullstack');

  // le poids et la largeur des lettres suivent la souris
  if (!calme && matchMedia('(hover: hover)').matches) {
    let x = 0, y = 0, en_attente = false;
    d.addEventListener('mousemove', e => {
      x = e.clientX; y = e.clientY;
      if (en_attente) return;
      en_attente = true;
      requestAnimationFrame(() => {
        lettres.forEach(l => {
          const r = l.getBoundingClientRect();
          const dist = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
          const k = Math.max(0, 1 - dist / 260);
          l.style.fontVariationSettings = `"wght" ${Math.round(500 + 400 * k)}, "wdth" ${Math.round(100 + 40 * k)}`;
        });
        en_attente = false;
      });
    });
  }

  // mot qui tourne dans le hero
  const mots = ['React', 'Next.js', 'Symfony', 'Python', 'SQL'];
  const rot = $('#rot');
  let i = 0;
  if (!calme) setInterval(() => { i = (i + 1) % mots.length; rot.textContent = mots[i]; }, 2200);

  // bandeau
  const bande = [...mots, 'PostgreSQL', 'Tailwind', 'Docker'].map(m => `<span>${m}</span>`).join('');
  $('#track').innerHTML = bande + bande;

  // lien actif dans la barre + progression
  const liens = [...d.querySelectorAll('.bar nav a')];
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    liens.forEach(a => a.setAttribute('aria-current', a.hash === '#' + e.target.id));
  }), { rootMargin: '-40% 0px -55% 0px' });
  d.querySelectorAll('main section').forEach(s => io.observe(s));

  const barre = $('#progress');
  addEventListener('scroll', () => {
    const h = d.documentElement.scrollHeight - innerHeight;
    barre.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
  }, { passive: true });

  // copier l’email
  const btn = $('#copy');
  btn.onclick = async () => {
    try {
      await navigator.clipboard.writeText($('#mail').textContent);
      btn.textContent = 'Email copié';
    } catch (e) {
      btn.textContent = 'Copie impossible';
    }
    setTimeout(() => (btn.textContent = "Copier l’email"), 2000);
  };
})();

(() => {
  const d = document, $ = s => d.querySelector(s);
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const survol = matchMedia('(hover: hover)').matches;

  // fond du hero : une grille de caractères qui se brouillent autour du curseur
  const hero = $('#haut'), cv = $('#field'), cx = cv.getContext('2d');
  const pool = '{}[]()<>=;:/*+-_$#@!?01&|~'.split('');
  const S = survol ? 20 : 26, dpr = Math.min(devicePixelRatio || 1, 2);
  let W, H, cols, cells, mx = -999, my = -999, run = false, tourne = false, dernier = 0;
  const rnd = () => pool[Math.random() * pool.length | 0];
  const taille = () => {
    const r = hero.getBoundingClientRect();
    W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / S);
    cells = Array.from({ length: cols * Math.ceil(H / S) }, rnd);
  };
  const dessiner = t => {
    const st = getComputedStyle(d.documentElement);
    const fg = st.getPropertyValue('--fg').trim(), ac = st.getPropertyValue('--accent').trim();
    cx.clearRect(0, 0, W, H);
    cx.font = '14px "JetBrains Mono", monospace';
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    for (let i = 0; i < cells.length; i++) {
      const x = (i % cols) * S + S / 2, y = (i / cols | 0) * S + S / 2;
      const k = Math.max(0, 1 - Math.hypot(x - mx, y - my) / 170);
      if (k > 0 && Math.random() < k * 0.25) cells[i] = rnd();
      const onde = 0.5 + 0.5 * Math.sin(x * 0.012 + y * 0.01 + t * 0.001);
      cx.globalAlpha = 0.07 + 0.08 * onde + 0.5 * k;
      cx.fillStyle = k > 0.15 ? ac : fg;
      cx.fillText(cells[i], x, y);
    }
    cx.globalAlpha = 1;
  };
  const boucle = t => {
    if (!run) { tourne = false; return; }
    if (survol || t - dernier > 50) { dernier = t; dessiner(t); }
    requestAnimationFrame(boucle);
  };
  new ResizeObserver(() => { taille(); dessiner(0); }).observe(hero);
  if (!calme) {
    new IntersectionObserver(([e]) => {
      run = e.isIntersecting;
      if (run && !tourne) { tourne = true; requestAnimationFrame(boucle); }
    }).observe(hero);
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
    });
    hero.addEventListener('pointerleave', () => { mx = my = -999; });
  }

  // lueur qui suit le curseur sur les projets
  d.querySelectorAll('.proj,.card').forEach(el => el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', e.clientX - r.left + 'px');
    el.style.setProperty('--my', e.clientY - r.top + 'px');
  }));

  // palette de commandes (Ctrl K)
  const pal = $('#pal'), pq = $('#pq'), pl = $('#pl');
  let ouvert = false, idx = 0, liste = [], avant;
  const va = h => () => $(h).scrollIntoView({ behavior: calme ? 'auto' : 'smooth' });
  const cmds = [
    ['Projets', va('#projets')], ['CoachStats', va('#coachstats')], ['Buddy', va('#buddy')], ['DummyJson', va('#dummyjson')],
    ['Compétences', va('#competences')], ['Parcours', va('#parcours')], ['Contact', va('#contact')],
    ['Copier l’email', () => $('#copy').click()],
    ['Télécharger le CV', () => $('a[href="cv.pdf"]').click()],
    ['Changer de thème', () => $('#theme').click()],
    ['Ouvrir GitHub', () => open('https://github.com/Touko74', '_blank', 'noopener')],
    ['Ouvrir LinkedIn', () => open('https://www.linkedin.com/in/touko-sanama-888434399', '_blank', 'noopener')]
  ];
  const rendre = () => {
    const q = pq.value.trim().toLowerCase();
    liste = cmds.filter(c => c[0].toLowerCase().includes(q));
    idx = Math.min(idx, Math.max(liste.length - 1, 0));
    pl.innerHTML = liste.map((c, i) => `<li role="option"${i === idx ? ' class="act" aria-selected="true"' : ''}>${c[0]}</li>`).join('')
      || '<li class="vide">Aucune commande ne correspond</li>';
  };
  const fermer = () => { ouvert = false; pal.hidden = true; if (avant) avant.focus(); };
  const ouvrir = () => { avant = d.activeElement; ouvert = true; pal.hidden = false; pq.value = ''; idx = 0; rendre(); pq.focus(); };
  const lancer = i => { const c = liste[i]; if (!c) return; fermer(); setTimeout(c[1], 0); };
  $('#openpal').onclick = ouvrir;
  pal.onclick = e => { if (e.target === pal) fermer(); };
  pq.oninput = () => { idx = 0; rendre(); };
  pl.onclick = e => lancer([...pl.children].indexOf(e.target.closest('li')));
  d.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ouvert ? fermer() : ouvrir(); return; }
    if (!ouvert) return;
    if (e.key === 'Escape') fermer();
    else if (e.key === 'Tab') e.preventDefault();
    else if (e.key === 'Enter') { e.preventDefault(); lancer(idx); }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && liste.length) {
      e.preventDefault();
      idx = (idx + (e.key === 'ArrowDown' ? 1 : liste.length - 1)) % liste.length;
      rendre();
    }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform)) $('#openpal').textContent = '⌘ K';
})();