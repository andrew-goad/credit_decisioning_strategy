'use strict';

for (const button of document.querySelectorAll('.print-brief')) {
  button.addEventListener('click', () => window.print());
}

const key = document.querySelector('.key-section');
if (key) {
  const search = key.querySelector('#findterm');
  const family = key.querySelector('#key-family');
  const choices = Array.from(key.querySelectorAll('[data-choice]'));
  const articles = new Map(Array.from(key.querySelectorAll('[data-field]'), node => [node.dataset.field, node]));
  const count = key.querySelector('#term-count');
  const empty = key.querySelector('#field-empty');
  const familyNames = new Map(Array.from(family.options, option => [option.value, option.text]));
  const normalized = value => value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const lookup = new Map(choices.map(button => [
    button.dataset.choice,
    normalized([button.textContent, button.dataset.alias, familyNames.get(button.dataset.family),
      articles.get(button.dataset.choice).querySelector('.entry-type').textContent,
      articles.get(button.dataset.choice).querySelector('.entry-definition').textContent].join(' '))
  ]));
  let active = 'application-count-and-product-mix';

  function selectField(id) {
    active = id;
    for (const [key, article] of articles) article.hidden = key !== active;
    for (const button of choices) button.setAttribute('aria-pressed', String(button.dataset.choice === active));
    empty.hidden = Boolean(active);
  }
  function filterFields(preferred = active) {
    const tokens = normalized(search.value).split(' ').filter(Boolean);
    const available = [];
    for (const button of choices) {
      const value = button.dataset.choice;
      const show = (!family.value || button.dataset.family === family.value) && tokens.every(t => lookup.get(value).includes(t));
      button.hidden = !show;
      if (show) available.push(value);
    }
    selectField(available.includes(preferred) ? preferred : available[0]);
    count.textContent = available.length + (available.length === 1 ? ' matching field' : ' matching fields');
    key.querySelector('.field-choices').scrollTop = 0;
  }
  function followLocation() {
    const target = window.location.hash.slice(1);
    if (familyNames.has(target) && target) {
      family.value = target;
      search.value = '';
      filterFields(null);
      key.scrollIntoView({block:'start'});
    } else if (target.startsWith('field-') && articles.has(target.slice(6))) {
      family.value = '';
      search.value = '';
      filterFields(target.slice(6));
      key.scrollIntoView({block:'start'});
    }
  }
  key.classList.add('key-ready');
  for (const button of choices) {
    button.addEventListener('click', () => {
      selectField(button.dataset.choice);
      if (window.matchMedia('(max-width: 700px)').matches) {
        key.querySelector('.field-reader').scrollIntoView({block:'nearest'});
      }
    });
  }
  search.addEventListener('input', () => filterFields());
  family.addEventListener('change', () => filterFields(null));
  search.form.addEventListener('submit', event => event.preventDefault());
  search.form.addEventListener('reset', () => {
    requestAnimationFrame(() => {filterFields('application-count-and-product-mix');search.focus();});
  });
  key.querySelector('.field-choices').addEventListener('keydown', event => {
    const supported = ['ArrowUp','ArrowDown','Home','End'];
    if (!supported.includes(event.key)) return;
    const visible = choices.filter(button => !button.hidden);
    const current = visible.indexOf(event.target);
    if (current < 0) return;
    event.preventDefault();
    const ix = event.key === 'Home' ? 0 : event.key === 'End' ? visible.length - 1
      : Math.max(0, Math.min(visible.length - 1, current + (event.key === 'ArrowUp' ? -1 : 1)));
    visible[ix].focus();
    selectField(visible[ix].dataset.choice);
  });
  const sharedQuery = new URLSearchParams(location.search).get('q');
  if (sharedQuery) search.value = sharedQuery;
  filterFields();
  followLocation();
  window.addEventListener('hashchange', followLocation);
}
