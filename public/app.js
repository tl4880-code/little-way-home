'use strict';

const state = { animals: [], species: 'all', status: 'all', selected: null, opener: null };
const grid = document.querySelector('#animal-grid');
const count = document.querySelector('#result-count');
const animalDialog = document.querySelector('#animal-dialog');
const inquiryDialog = document.querySelector('#inquiry-dialog');
const statusLabels = { 'updates-pending': 'Updates to come', 'in-care': 'In care', 'seeking-home': 'Looking for a home', adopted: 'Adopted' };
const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const safeImage = (value) => typeof value === 'string' && (/^\/(?!\/)/.test(value) || /^https?:\/\//.test(value)) ? escapeHTML(value) : '';
const normalizedSpecies = (value) => String(value || '').toLowerCase().replace(/s$/, '');
const titleCase = (value) => value ? value.charAt(0).toUpperCase() + value.slice(1) : '';

function imageMarkup(animal, side, extraClass = '') {
  const image = safeImage(animal[`${side}Image`]);
  const label = animal[`${side}Label`] || (side === 'before' ? 'Before rescue' : 'After care');
  const alt = `${animal.isDemo ? 'Illustrated ' : ''}${label}: ${animal.name}`;
  if (animal.composite && image) return `<div class="composite-image ${extraClass}" data-composite-src="${image}" data-composite-side="${side}" role="img" aria-label="${escapeHTML(alt)}"></div>`;
  return image ? `<img class="${extraClass}" src="${image}" alt="${escapeHTML(alt)}" loading="lazy">` : '<div class="image-unavailable">Photo coming soon</div>';
}

function watchImageErrors(container) {
  container.querySelectorAll('[data-composite-src]').forEach((element) => {
    element.style.backgroundImage = `url(${JSON.stringify(element.dataset.compositeSrc)})`;
    element.style.backgroundPosition = element.dataset.compositeSide === 'before' ? 'left center' : 'right center';
  });
  container.querySelectorAll('img').forEach((img) => img.addEventListener('error', () => {
    img.style.visibility = 'hidden';
    img.parentElement.setAttribute('aria-label', 'Image currently unavailable');
  }, { once: true }));
}

function renderAnimals() {
  const animals = state.animals
    .filter((animal) => (state.species === 'all' || normalizedSpecies(animal.species) === state.species) && (state.status === 'all' || animal.status === state.status))
    .sort((a, b) => Number(Boolean(a.isDemo)) - Number(Boolean(b.isDemo)));
  count.textContent = `${animals.length} ${animals.length === 1 ? 'story' : 'stories'} to get to know`;
  grid.setAttribute('aria-busy', 'false');
  if (!animals.length) {
    grid.innerHTML = '<div class="empty-state"><h3>No stories here just yet.</h3><p>Try a different filter to meet the others.</p><button type="button" id="reset-filters">Show all animals</button></div>';
    document.querySelector('#reset-filters').addEventListener('click', resetFilters);
    return;
  }
  grid.innerHTML = animals.map((animal) => {
    const meta = [titleCase(normalizedSpecies(animal.species)), animal.age, animal.sex].filter(Boolean).join(' · ');
    return `<article class="animal-card"><button type="button" class="card-open" data-id="${escapeHTML(animal.id)}" aria-label="Read ${escapeHTML(animal.name)}’s story"><div class="card-image"><div class="card-image-half">${imageMarkup(animal, 'before')}<span class="photo-label">${escapeHTML(animal.beforeLabel || 'Before rescue')}</span></div><div class="card-image-half">${imageMarkup(animal, 'after')}<span class="photo-label">${escapeHTML(animal.afterLabel || 'After care')}</span></div>${animal.isDemo ? '<span class="demo-badge">Illustrated demo</span>' : '<span class="demo-badge">Rescue photos</span>'}</div><div class="card-title-row"><h3>${escapeHTML(animal.name)}</h3><span class="card-arrow" aria-hidden="true">↗</span></div><p class="card-meta">${escapeHTML(meta)}</p><p class="card-summary">${escapeHTML(animal.summary)}</p><span class="status-badge ${escapeHTML(animal.status)}">${escapeHTML(statusLabels[animal.status] || 'Following their story')}</span></button></article>`;
  }).join('');
  grid.querySelectorAll('.card-open').forEach((button) => button.addEventListener('click', () => openAnimal(button.dataset.id, button)));
  watchImageErrors(grid);
}

function resetFilters() {
  state.species = 'all';
  state.status = 'all';
  document.querySelector('#status-filter').value = 'all';
  updateSpeciesButtons();
  renderAnimals();
}

function updateSpeciesButtons() {
  document.querySelectorAll('[data-species]').forEach((button) => {
    const active = button.dataset.species === state.species;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

async function loadAnimals() {
  grid.setAttribute('aria-busy', 'true');
  grid.innerHTML = '<div class="loading-state"><span class="loading-dot" aria-hidden="true"></span> Gathering their stories…</div>';
  count.textContent = '';
  try {
    const response = await fetch('/api/animals');
    if (!response.ok) throw new Error('Unable to load stories');
    const data = await response.json();
    if (!Array.isArray(data.animals)) throw new Error('Unexpected response');
    state.animals = data.animals.filter(animal => !animal.isDemo);
    renderAnimals();
  } catch (error) {
    grid.setAttribute('aria-busy', 'false');
    grid.innerHTML = '<div class="error-state"><h3>The stories couldn’t load.</h3><p>Please try again in a moment.</p><button id="retry-stories" type="button">Try again</button></div>';
    document.querySelector('#retry-stories').addEventListener('click', loadAnimals);
  }
}

function openAnimal(id, opener) {
  const animal = state.animals.find((item) => String(item.id) === String(id));
  if (!animal) return;
  state.selected = animal;
  state.opener = opener;
  const meta = [titleCase(normalizedSpecies(animal.species)), animal.age, animal.sex, animal.location].filter(Boolean).join(' · ');
  const needs = Array.isArray(animal.needs) ? animal.needs : [];
  const timeline = Array.isArray(animal.timeline) ? animal.timeline : [];
  const inquiryAvailable = animal.status === 'seeking-home';
  const afterLabel = animal.afterLabel || 'After care';
  const beforeLabel = animal.beforeLabel || 'Before rescue';
  const originals = !animal.isDemo && !animal.composite ? `<div class="original-photo-links"><a href="${safeImage(animal.beforeImage)}" target="_blank" rel="noopener">View full photo: ${escapeHTML(beforeLabel)} ↗</a><a href="${safeImage(animal.afterImage)}" target="_blank" rel="noopener">View full photo: ${escapeHTML(afterLabel)} ↗</a></div>` : '';
  const paired = animal.photoLayout === 'paired';
  const photoComparison = paired
    ? `<div class="paired-photos"><figure><div class="paired-photo">${imageMarkup(animal, 'before')}</div><figcaption>${escapeHTML(beforeLabel)}</figcaption></figure><figure><div class="paired-photo">${imageMarkup(animal, 'after')}</div><figcaption>${escapeHTML(afterLabel)}</figcaption></figure></div><p class="comparison-instruction">Before and after, side by side</p>`
    : `<div class="comparison" id="animal-comparison">${imageMarkup(animal, 'after', 'comparison-after')}${imageMarkup(animal, 'before', 'comparison-before')}<span class="before-label">${escapeHTML(beforeLabel)}</span><span class="after-label">${escapeHTML(afterLabel)}</span><span class="comparison-line"><span class="comparison-handle" aria-hidden="true">↔</span></span><input type="range" min="0" max="100" value="50" id="comparison-range" aria-label="Compare ${escapeHTML(beforeLabel)} and ${escapeHTML(afterLabel)}. Move left to reveal ${escapeHTML(afterLabel)}." aria-valuetext="Half ${escapeHTML(beforeLabel)}, half ${escapeHTML(afterLabel)}"></div><p class="comparison-instruction">Slide to compare the photos · Use arrow keys, too</p>`;
  document.querySelector('#animal-dialog-body').innerHTML = `<div class="animal-detail${paired ? ' paired-detail' : ''}"><div class="detail-visual">${photoComparison}<p class="photo-note">${escapeHTML(animal.photoNote || (animal.isDemo ? 'Illustrated example. This is a simulated rescue story, not a live adoption listing.' : 'Images and updates shared by the rescuer.'))}</p>${originals}</div><div class="detail-content"><p class="eyebrow">${animal.isDemo ? 'An illustrated rescue story' : 'A personal rescue story'}</p><h2 id="animal-dialog-title">${escapeHTML(animal.name)}</h2><p class="detail-meta">${escapeHTML(meta)}</p><span class="status-badge ${escapeHTML(animal.status)}">${escapeHTML(statusLabels[animal.status] || 'Following their story')}</span><p class="detail-story">${escapeHTML(animal.story || animal.summary)}</p>${needs.length ? `<h3 class="detail-subheading">What ${escapeHTML(animal.name)} needs</h3><ul class="needs-list">${needs.map((need) => `<li>${escapeHTML(need)}</li>`).join('')}</ul>` : ''}${timeline.length ? `<h3 class="detail-subheading">The days in between</h3><ol class="timeline">${timeline.map((entry) => `<li><span class="timeline-date">${escapeHTML(entry.date)}</span><span class="timeline-title">${escapeHTML(entry.title)}</span><p class="timeline-note">${escapeHTML(entry.note)}</p></li>`).join('')}</ol>` : ''}<div class="detail-action">${inquiryAvailable ? `<button type="button" id="open-inquiry" class="button button-dark">${animal.isDemo ? 'Try an adoption inquiry' : `Ask about ${escapeHTML(animal.name)}`} <span aria-hidden="true">↗</span></button><p>${animal.isDemo ? 'Practice inquiry — this example is not a live adoption listing.' : 'An inquiry is a first conversation, not an adoption commitment.'}</p>` : `<p>${animal.status === 'updates-pending' ? 'More details and adoption updates will be added here.' : animal.status === 'adopted' ? 'This story has found a home. You can meet the others in the stories above.' : 'Care comes first. This animal is not currently available for adoption.'}</p>`}</div></div></div>`;
  const range = document.querySelector('#comparison-range');
  range?.addEventListener('input', () => {
    document.querySelector('#animal-comparison').style.setProperty('--position', `${range.value}%`);
    range.setAttribute('aria-valuetext', `${range.value}% ${beforeLabel}, ${100 - Number(range.value)}% ${afterLabel}`);
  });
  document.querySelector('#open-inquiry')?.addEventListener('click', () => openInquiry(animal));
  if (normalizedSpecies(animal.species) === 'dog' && !animal.isDemo && animal.status !== 'adopted') {
    const internationalButton = document.createElement('button');
    internationalButton.type = 'button';
    internationalButton.className = 'button international-story-button';
    internationalButton.textContent = 'Ask about international adoption ↗';
    internationalButton.addEventListener('click', () => {
      animalDialog.close();
      document.dispatchEvent(new CustomEvent('still-here:international-adoption', {
        detail: { animalId: animal.id, animalName: animal.name, returnToStory: () => openAnimal(animal.id, opener) }
      }));
    });
    document.querySelector('.detail-action').append(internationalButton);
    const internationalNote = document.createElement('p');
    internationalNote.textContent = 'A first conversation. Availability and travel readiness still need review.';
    document.querySelector('.detail-action').append(internationalNote);
  }
  watchImageErrors(document.querySelector('#animal-dialog-body'));
  animalDialog.showModal();
}

function openInquiry(animal) {
  animalDialog.close();
  const form = document.querySelector('#inquiry-form');
  form.reset();
  document.querySelector('#inquiry-animal-id').value = animal.id;
  document.querySelector('#inquiry-intro').textContent = `Tell me a little about the home you could offer ${animal.name}.`;
  document.querySelector('#inquiry-demo-note').textContent = animal.isDemo ? 'Practice inquiry — this example is not a live adoption listing. Use sample details if you are just trying the website.' : '';
  document.querySelector('#consent-text').textContent = animal.isDemo ? 'I understand this is a demo and agree to save these details as a practice inquiry.' : 'I agree to save these details with my inquiry so the rescue organizer can review them.';
  document.querySelector('#inquiry-error').textContent = '';
  document.querySelector('#inquiry-form-content').hidden = false;
  document.querySelector('#inquiry-success').hidden = true;
  document.querySelector('#inquiry-submit').disabled = false;
  document.querySelector('#inquiry-submit').innerHTML = 'Save my interest <span aria-hidden="true">↗</span>';
  inquiryDialog.showModal();
}

document.querySelectorAll('[data-species]').forEach((button) => button.addEventListener('click', () => {
  state.species = button.dataset.species;
  updateSpeciesButtons();
  renderAnimals();
}));

document.querySelector('#status-filter').addEventListener('change', (event) => {
  state.status = event.target.value;
  renderAnimals();
});

document.querySelectorAll('[data-close-dialog]').forEach((button) => button.addEventListener('click', () => document.getElementById(button.dataset.closeDialog).close()));

for (const dialog of [animalDialog, inquiryDialog]) {
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    // Keep focus in the next dialog when a story leads to an inquiry.
    setTimeout(() => { if (!document.querySelector('dialog[open]')) state.opener?.focus(); }, 0);
  });
}

document.querySelector('#inquiry-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const button = document.querySelector('#inquiry-submit');
  const error = document.querySelector('#inquiry-error');
  button.disabled = true;
  button.textContent = 'Saving…';
  error.textContent = '';
  const values = Object.fromEntries(new FormData(form).entries());
  values.consent = form.elements.consent.checked;
  for (const key of ['fullName', 'email', 'city', 'message']) values[key] = String(values[key] || '').trim();
  try {
    const response = await fetch('/api/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || data.message || 'Your inquiry could not be saved. Please try again.');
    document.querySelector('#inquiry-form-content').hidden = true;
    document.querySelector('#inquiry-success').hidden = false;
    document.querySelector('#inquiry-success-message').textContent = state.selected?.isDemo ? 'Your practice inquiry has been saved on this website. This is a demo, so no adoption is arranged and no email has been sent.' : (data.message || 'Your interest has been saved on this website for the rescue organizer to review. No email has been sent.');
    document.querySelector('#inquiry-reference').textContent = data.id ? `Your reference: ${data.id}` : '';
    inquiryDialog.scrollTop = 0;
    document.querySelector('#inquiry-success button').focus();
  } catch (failure) {
    error.textContent = failure.message || 'Your inquiry could not be saved. Please try again.';
    button.disabled = false;
    button.innerHTML = 'Save my interest <span aria-hidden="true">↗</span>';
  }
});

loadAnimals();
