(() => {
  'use strict';
  const data = Array.isArray(window.FAMILY_TREE_DATA) ? window.FAMILY_TREE_DATA : [];
  const page = document.body.dataset.page;
  const $ = id => document.getElementById(id);
  const byId = new Map(data.map(person => [person.id, person]));
  const children = new Map(data.map(person => [person.id, []]));
  const roots = [];
  for (const person of data) {
    if (person.pid && children.has(person.pid)) children.get(person.pid).push(person);
    else roots.push(person);
  }
  const clean = value => String(value || '').trim();
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  function initials(name) {
    const words = clean(name).match(/[A-Za-z0-9]+/g) || [];
    return words.slice(0, 2).map(word => word[0]).join('').toUpperCase() || '?';
  }
  function depthOf(person) {
    let depth = 1;
    let current = person;
    while (current.pid && byId.has(current.pid)) { depth++; current = byId.get(current.pid); }
    return depth;
  }
  const maxDepth = data.length ? Math.max(...data.map(depthOf)) : 0;
  function avatarSVG(person) {
    const id = Number(person.id) || 0;
    const hue = (id * 47) % 360;
    const shirtHue = (hue + 55) % 360;
    const skins = ['#f2c9a0', '#e8b58c', '#c98d64', '#9c6547', '#f0c7a5'];
    const hairColors = ['#2b2320', '#4a3024', '#6b472b', '#20242a', '#7a5335'];
    const skin = skins[id % skins.length];
    const hair = hairColors[id % hairColors.length];
    const variant = id % 4;
    const hairPaths = [
      'M19 25c0-12 6-17 13-17s13 5 13 17c-4-2-7-6-8-10-3 5-8 8-18 10z',
      'M18 26c-1-13 6-19 14-19s15 6 14 19c-3-3-5-7-5-11-4 4-10 7-23 11z',
      'M19 25c1-11 6-16 13-16 8 0 13 6 13 17-5-1-9-4-12-8-3 4-7 6-14 7z',
      'M18 26c0-12 6-19 14-19s14 7 14 19c-4-2-7-5-8-9-3 4-10 7-20 9z'
    ];
    const title = escapeHTML(`Avatar for ${person.Name}`);
    return `<svg viewBox="0 0 64 64" role="img" aria-label="${title}"><rect width="64" height="64" rx="13" fill="hsl(${hue} 48% 88%)"/><path d="M7 64c1-15 11-23 25-23s24 8 25 23" fill="hsl(${shirtHue} 48% 43%)"/><circle cx="32" cy="27" r="13" fill="${skin}"/><path d="${hairPaths[variant]}" fill="${hair}"/><circle cx="27" cy="28" r="1.2" fill="#26332d"/><circle cx="37" cy="28" r="1.2" fill="#26332d"/><path d="M28 34c2 2 6 2 8 0" fill="none" stroke="#7c493a" stroke-width="1.4" stroke-linecap="round"/><circle cx="54" cy="10" r="7" fill="hsl(${hue} 55% 45%)"/><text x="54" y="13" text-anchor="middle" font-size="8" font-family="system-ui, sans-serif" fill="white">${id}</text></svg>`;
  }
  function details(person) {
    const partner = clean(person.PartnerName);
    const village = clean(person.village);
    const note = clean(person.Children);
    return {
      partner,
      village,
      note,
      html: `${partner ? `<span class="partner"><span aria-hidden="true">♥</span> ${escapeHTML(partner)}</span>` : ''}${village ? `<span class="village">Village: ${escapeHTML(village)}</span>` : ''}${note ? `<span class="children-note">Children: ${escapeHTML(note)}</span>` : ''}`
    };
  }
  function avatar(person) {
    return `<span class="avatar" data-avatar="${person.id}">${avatarSVG(person)}</span>`;
  }
  function treeCard(person) {
    const info = details(person);
    const count = children.get(person.id).length;
    return `<article class="person-card" data-person-id="${person.id}">${avatar(person)}<span class="person-copy"><span class="person-name">${escapeHTML(person.Name)}</span>${info.html}</span>${count ? `<button type="button" class="branch-toggle" data-toggle="${person.id}" aria-expanded="true" aria-label="Collapse ${escapeHTML(person.Name)} branch">−</button>` : ''}</article>`;
  }
  function treeList(people) {
    return `<ul>${people.map(person => `<li data-node="${person.id}">${treeCard(person)}${children.get(person.id).length ? treeList(children.get(person.id)) : ''}</li>`).join('')}</ul>`;
  }
  function outlineCard(person) {
    const info = details(person);
    const count = children.get(person.id).length;
    return `<span class="outline-card" data-person-id="${person.id}">${avatar(person)}<span class="person-copy"><span class="person-name">${escapeHTML(person.Name)}</span>${info.html}</span>${count ? `<span class="outline-count">${count} ${count === 1 ? 'child' : 'children'}</span>` : ''}</span>`;
  }
  function outlineList(people, depth = 1) {
    return `<ul class="outline-list">${people.map(person => {
      const kids = children.get(person.id);
      if (!kids.length) return `<li><div class="outline-leaf">${outlineCard(person)}</div></li>`;
      return `<li><details class="outline-item" data-outline-id="${person.id}"${depth <= 2 ? ' open' : ''}><summary>${outlineCard(person)}</summary>${outlineList(kids, depth + 1)}</details></li>`;
    }).join('')}</ul>`;
  }
  function loadOptionalPhotos() {
    for (const holder of document.querySelectorAll('[data-avatar]')) {
      const person = byId.get(Number(holder.dataset.avatar));
      if (!person) continue;
      const source = clean(person.photo) || `photos/${person.id}.svg`;
      const probe = new Image();
      probe.onload = () => {
        const image = document.createElement('img');
        image.src = source;
        image.alt = '';
        holder.replaceChildren(image);
      };
      probe.src = source;
    }
  }
  function clearFocus() {
    for (const card of document.querySelectorAll('.focus')) card.classList.remove('focus');
  }
  function openAncestors(person) {
    let current = person;
    while (current && current.pid) {
      const treeParent = document.querySelector(`.tree-canvas li[data-node="${current.pid}"]`);
      if (treeParent) treeParent.classList.remove('collapsed');
      const outlineParent = document.querySelector(`.outline-item[data-outline-id="${current.pid}"]`);
      if (outlineParent) outlineParent.open = true;
      current = byId.get(current.pid);
    }
    const own = document.querySelector(`.outline-item[data-outline-id="${person.id}"]`);
    if (own) own.open = true;
  }
  function focusPerson(id) {
    clearFocus();
    const person = byId.get(Number(id));
    if (!person) return;
    openAncestors(person);
    const card = document.querySelector(`[data-person-id="${id}"]`);
    if (card) {
      card.classList.add('focus');
      card.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    }
    if ($('status')) $('status').textContent = `Showing ${person.Name}.`;
  }
  function searchPeople() {
    const input = $('search');
    const query = input.value.trim().toLowerCase();
    const results = $('search-results');
    results.replaceChildren();
    if (!query) {
      results.hidden = true;
      $('status').textContent = `${data.length} people · ${maxDepth} generations.`;
      clearFocus();
      return;
    }
    const matches = data.filter(person => [person.Name, person.PartnerName, person.village, person.Children].some(value => clean(value).toLowerCase().includes(query)));
    $('status').textContent = `${matches.length} ${matches.length === 1 ? 'match' : 'matches'} for “${input.value.trim()}”.`;
    if (!matches.length) { results.hidden = true; clearFocus(); return; }
    results.hidden = false;
    for (const person of matches.slice(0, 12)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = person.Name;
      button.addEventListener('click', () => focusPerson(person.id));
      results.append(button);
    }
    if (matches.length > 12) {
      const more = document.createElement('span');
      more.className = 'status';
      more.textContent = `+ ${matches.length - 12} more`;
      results.append(more);
    }
    if (matches.length === 1) focusPerson(matches[0].id);
  }
  function expandAll(open) {
    if (page === 'outline') {
      for (const item of document.querySelectorAll('.outline-item')) item.open = open || item.dataset.outlineId === '1';
    } else {
      for (const item of document.querySelectorAll('.tree-canvas li')) item.classList.toggle('collapsed', !open && item.dataset.node !== '1');
    }
  }
  if (!data.length) {
    const target = page === 'outline' ? $('outline') : $('tree-canvas');
    if (target) target.textContent = 'Family data could not be loaded. Check that data.js is next to this page.';
    return;
  }
  if ($('people-count')) $('people-count').textContent = `${data.length} people`;
  if ($('generation-count')) $('generation-count').textContent = `${maxDepth} generations`;
  if (page === 'outline') {
    $('outline').innerHTML = outlineList(roots);
  } else {
    $('tree-canvas').innerHTML = treeList(roots);
    let zoom = 1;
    function setZoom(value) {
      zoom = Math.max(0.25, Math.min(1.6, value));
      $('tree-canvas').style.zoom = String(zoom);
      $('zoom-label').textContent = Math.round(zoom * 100) + '%';
    }
    function fitTree() {
      const canvas = $('tree-canvas');
      const viewport = $('tree-viewport');
      canvas.style.zoom = '1';
      const naturalWidth = canvas.scrollWidth;
      setZoom(Math.min(1, Math.max(0.25, (viewport.clientWidth - 24) / naturalWidth)));
    }
    $('zoom-in').addEventListener('click', () => setZoom(zoom + 0.1));
    $('zoom-out').addEventListener('click', () => setZoom(zoom - 0.1));
    $('zoom-fit').addEventListener('click', fitTree);
    $('tree-canvas').addEventListener('click', event => {
      const button = event.target.closest('[data-toggle]');
      if (!button) return;
      const item = button.closest('li');
      const collapsed = item.classList.toggle('collapsed');
      button.textContent = collapsed ? '+' : '−';
      button.setAttribute('aria-expanded', String(!collapsed));
      button.setAttribute('aria-label', `${collapsed ? 'Expand' : 'Collapse'} ${byId.get(Number(button.dataset.toggle)).Name} branch`);
    });
    const viewport = $('tree-viewport');
    let dragging = false, startX = 0, startY = 0, startLeft = 0, startTop = 0;
    viewport.addEventListener('pointerdown', event => {
      if (event.target.closest('button')) return;
      dragging = true; startX = event.clientX; startY = event.clientY; startLeft = viewport.scrollLeft; startTop = viewport.scrollTop;
      viewport.classList.add('dragging'); viewport.setPointerCapture(event.pointerId);
    });
    viewport.addEventListener('pointermove', event => {
      if (!dragging) return;
      viewport.scrollLeft = startLeft - (event.clientX - startX);
      viewport.scrollTop = startTop - (event.clientY - startY);
    });
    function stopDrag() { dragging = false; viewport.classList.remove('dragging'); }
    viewport.addEventListener('pointerup', stopDrag);
    viewport.addEventListener('pointercancel', stopDrag);
    requestAnimationFrame(fitTree);
  }
  $('expand-all').addEventListener('click', () => expandAll(true));
  $('collapse-all').addEventListener('click', () => expandAll(false));
  $('search').addEventListener('input', searchPeople);
  $('search').addEventListener('keydown', event => { if (event.key === 'Escape') { $('search').value = ''; searchPeople(); } });
  document.addEventListener('keydown', event => {
    if (event.key === '/' && document.activeElement !== $('search')) { event.preventDefault(); $('search').focus(); }
  });
  searchPeople();
  loadOptionalPhotos();
})();
