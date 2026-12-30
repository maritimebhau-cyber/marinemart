'use strict';

const form = document.querySelector('form[role="search"]');
if (form) {
  const field = form.querySelector('input');
  const count = document.querySelector('[data-count]');
  const reset = document.querySelector('.reset');
  const empty = document.querySelector('.empty');
  const isIndex = document.querySelector('ul.index') !== null;
  const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const entries = Array.from(document.querySelectorAll('[data-search]'), element => ({
    element,
    keywords: normalize(element.dataset.search),
  }));

  function filterDirectory() {
    const words = normalize(field.value).split(' ');
    let total = 0;
    for (const { element, keywords } of entries) {
      element.hidden = !words.every(word => keywords.includes(word));
      if (!element.hidden) total++;
    }
    const unit = isIndex
      ? (total === 1 ? 'entry' : 'entries')
      : (total === 1 ? 'category' : 'categories');
    count.textContent = total + ' ' + unit;
    reset.hidden = !field.value;
    empty.hidden = total > 0;
  }

  field.addEventListener('input', filterDirectory);
  form.addEventListener('submit', event => {
    event.preventDefault();
    filterDirectory();
    document.getElementById('directory').scrollIntoView({ block: 'start' });
  });
  reset.addEventListener('click', () => {
    field.value = '';
    filterDirectory();
    field.focus();
  });
  window.addEventListener('pageshow', filterDirectory);
  filterDirectory();
  form.hidden = false;
}

// Preserve service links shared from the Next.js directory.
const requested = new URLSearchParams(location.search).get('service');
if (requested && !location.hash) {
  const service = Array.from(document.querySelectorAll('.items li')).find(
    item => item.textContent.toLowerCase() === requested.trim().toLowerCase(),
  );
  if (service) location.hash = service.id;
}
