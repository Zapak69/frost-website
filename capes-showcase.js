(function () {
  const CAPES_BASE = 'https://cdn.frostclient.eu/launcher/capes/';
  const CAPES_JSON_URL = CAPES_BASE + 'capes.json';
  const COSMETICS_JSON_URL = CAPES_BASE + 'cosmetics/cosmetics.json';
  const STORE_URL = 'https://store.frostclient.eu/';
  const TYPES = [
    { slot: 'cloak', title: 'Cloaks', href: 'cloaks', art: ['aurora', 'frost_dragon', 'galaxy'] },
    { slot: 'hat', title: 'Hats', href: 'hats', art: ['void_mask', 'astral_hat'] },
    { slot: 'gloves', title: 'Gloves', href: 'gloves', art: ['astral_gloves'] },
    { slot: 'boots', title: 'Boots', href: 'boots', art: ['winged_boots'] },
    { slot: 'back', title: 'Backblings', href: 'backblings', art: ['void_wings', 'astral_wings'] },
    { slot: 'pet', title: 'Pets', href: 'pets', art: ['pet_red_panda'] },
    { slot: 'effect', title: 'Effects', href: 'effects', art: ['cobra_snake'] },
    { slot: 'emote', title: 'Emotes', href: 'emotes', art: ['disco'] }
  ];
  const grid = document.getElementById('capesShowcaseGrid');
  if (!grid) return;
  const section = grid.closest('section');

  function releaseTime(cape) {
    const t = cape.store && cape.store.releaseDate ? new Date(cape.store.releaseDate).getTime() : NaN;
    return isNaN(t) ? 0 : t;
  }

  function limitedExpired(cape) {
    const until = cape.store && cape.store.limitedUntil ? new Date(cape.store.limitedUntil).getTime() : NaN;
    return !isNaN(until) && until <= Date.now();
  }

  function onSale(item) {
    return item && item.store && !item.store.subscription && item.store.hidden !== true && item.file && item.mature !== true && !limitedExpired(item);
  }

  function pickArt(type, items) {
    return type.art.map(function (id) {
      return items.find(function (item) { return item.id === id; });
    }).find(Boolean) || items.slice().sort(function (a, b) {
      return releaseTime(b) - releaseTime(a);
    })[0];
  }

  function fileUrl(file) {
    return CAPES_BASE + file.split('/').map(encodeURIComponent).join('/');
  }

  const previews = [];
  const animated = [];
  const CSS_CAPE_FACES = [
    ['front', 1, 1],
    ['back', 12, 1],
    ['left', 0, 1],
    ['right', 11, 1],
    ['top', 1, 0],
    ['bottom', 11, 0]
  ];

  function buildAnimated(wrap, cape) {
    const stage = document.createElement('div');
    stage.className = 'capes-3d';
    const body = document.createElement('div');
    body.className = 'capes-3d-body';
    const imgs = [];
    CSS_CAPE_FACES.forEach(function (f) {
      const face = document.createElement('div');
      face.className = 'capes-3d-face capes-3d-' + f[0];
      const img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      img.style.left = 'calc(var(--u) * ' + (-f[1]) + ')';
      img.style.top = 'calc(var(--u) * ' + (-f[2]) + ')';
      face.appendChild(img);
      body.appendChild(face);
      imgs.push(img);
    });
    stage.appendChild(body);
    wrap.appendChild(stage);
    animated.push({ imgs: imgs, url: fileUrl(String(cape.animated)) });
  }

  function startAnimated() {
    animated.forEach(function (item) {
      item.imgs.forEach(function (img) {
        img.src = item.url;
      });
    });
  }

  function buildCard(type, cape, total) {
    const card = document.createElement('a');
    card.className = 'capes-showcase-card';
    card.href = STORE_URL + type.href;
    card.rel = 'noopener';
    const wrap = document.createElement('div');
    wrap.className = 'capes-showcase-preview';
    card.appendChild(wrap);
    if (type.slot !== 'cloak') {
      const art = document.createElement('img');
      art.className = 'capes-showcase-art';
      art.alt = '';
      art.loading = 'lazy';
      art.decoding = 'async';
      art.src = fileUrl(cape.file) + (cape.rev ? '?v=' + encodeURIComponent(cape.rev) : '');
      wrap.appendChild(art);
    } else if (cape.animated) {
      buildAnimated(wrap, cape);
    } else {
      const flat = document.createElement('div');
      flat.className = 'capes-showcase-flat';
      flat.style.backgroundImage = 'url("' + fileUrl(cape.file) + '")';
      wrap.appendChild(flat);
      previews.push({ cape: cape, wrap: wrap, flat: flat });
    }
    const meta = document.createElement('div');
    meta.className = 'capes-showcase-meta';
    const name = document.createElement('span');
    name.className = 'capes-showcase-name';
    name.textContent = type.title;
    meta.appendChild(name);
    const count = document.createElement('span');
    count.className = 'capes-showcase-count';
    count.textContent = total + ' in the store';
    meta.appendChild(count);
    card.appendChild(meta);
    return card;
  }

  let viewer = null;
  function getViewer() {
    if (viewer || typeof skinview3d === 'undefined') return viewer;
    try {
      viewer = new skinview3d.SkinViewer({ canvas: document.createElement('canvas'), width: 300, height: 392, renderPaused: true, preserveDrawingBuffer: true });
      viewer.controls.enabled = false;
      viewer.autoRotate = false;
      viewer.playerObject.rotation.y = Math.PI + 0.5;
      viewer.playerObject.skin.visible = false;
      viewer.controls.target.set(0, -0.5, 0);
      viewer.camera.position.set(0, 9, 24);
      viewer.camera.lookAt(0, -0.5, 0);
    } catch (err) {
      viewer = null;
    }
    return viewer;
  }

  function render3d() {
    const v = getViewer();
    if (!v) return;
    let queue = Promise.resolve();
    previews.forEach(function (item) {
      queue = queue.then(function () {
        return fetch(fileUrl(item.cape.file), { cache: 'force-cache' }).then(function (r) {
          if (!r.ok) throw new Error('http_' + r.status);
          return r.blob();
        }).then(function (blob) {
          const url = URL.createObjectURL(blob);
          return v.loadCape(url).then(function () {
            URL.revokeObjectURL(url);
            v.playerObject.skin.visible = false;
            v.playerObject.cape.visible = true;
            v.controls.update();
            v.render();
            const img = document.createElement('img');
            img.className = 'capes-showcase-img';
            img.alt = item.cape.name || '';
            img.src = v.canvas.toDataURL('image/png');
            item.wrap.replaceChild(img, item.flat);
          });
        }).catch(function () {});
      });
    });
  }

  function loadViewerScript() {
    startAnimated();
    if (!previews.length) {
      return;
    }
    if (typeof skinview3d !== 'undefined') {
      render3d();
      return;
    }
    const script = document.createElement('script');
    script.src = 'skinview3d.js';
    script.onload = render3d;
    document.body.appendChild(script);
  }

  function loadList(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('http_' + r.status);
      return r.json();
    }).then(function (data) {
      return Array.isArray(data) ? data.filter(onSale) : [];
    }).catch(function () {
      return [];
    });
  }

  Promise.all([loadList(CAPES_JSON_URL), loadList(COSMETICS_JSON_URL)]).then(function (lists) {
    const all = lists[0].concat(lists[1]);
    TYPES.forEach(function (type) {
      const items = all.filter(function (item) { return (item.slot || 'cloak') === type.slot; });
      if (items.length) grid.appendChild(buildCard(type, pickArt(type, items), items.length));
    });
    if (!grid.children.length) {
      section.hidden = true;
      return;
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) {
          io.disconnect();
          loadViewerScript();
        }
      }, { rootMargin: '400px 0px' });
      io.observe(section);
    } else {
      loadViewerScript();
    }
  }).catch(function () {
    section.hidden = true;
  });
})();
