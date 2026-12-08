'use strict';

const $ = selector => document.querySelector(selector);
const form = $('#story-form');
const state = {token: '', animals: [], inquiries: [], selected: null, photos: {before: null, after: null}, busy: false};
const statusNames = {'updates-pending': 'Updates to come', 'in-care': 'In care', 'seeking-home': 'Seeking a home', adopted: 'Adopted'};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function notice(message, error = false) {
  $('#notice').textContent = message;
  $('#notice').classList.toggle('error', error);
}

function formMessage(message, error = false) {
  $('#form-message').textContent = message;
  $('#form-message').classList.toggle('error', error);
}

async function api(url, options = {}) {
  const headers = {'x-studio-token': state.token, ...options.headers};
  if (options.body) headers['Content-Type'] = 'application/json';
  const response = await fetch(url, {...options, headers});
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Unable to save this change. Please try again.');
  return data;
}

function createAnimalCard(animal) {
  const card = el('article', `animal-card${state.selected?.id === animal.id ? ' selected' : ''}`);
  const top = el('div', 'animal-card-top');
  const avatar = el('div', `animal-avatar${animal.composite ? ' composite' : ''}`);
  const photo = el('img');
  photo.src = animal.afterImage;
  photo.alt = `${animal.name} after care`;
  photo.loading = 'lazy';
  avatar.append(photo);
  const heading = el('div');
  heading.append(el('h3', '', animal.name), el('p', 'animal-meta', [animal.species === 'cat' ? 'Cat' : 'Dog', animal.location].filter(Boolean).join(' · ')));
  top.append(avatar, heading);
  const copy = el('div', 'animal-card-copy');
  copy.append(el('p', 'animal-summary', animal.summary));
  const badges = el('div');
  badges.append(el('span', 'badge', statusNames[animal.status] || animal.status));
  if (animal.isDemo) badges.append(el('span', 'badge example', 'Example'));
  const actions = el('div', 'animal-actions');
  const edit = el('button', 'button secondary', 'Edit story');
  edit.type = 'button';
  edit.addEventListener('click', () => { if (!state.busy) openEditor(animal); });
  const remove = el('button', 'text-button', 'Delete');
  remove.type = 'button';
  remove.addEventListener('click', () => deleteStory(animal, remove));
  actions.append(edit, remove);
  copy.append(badges, actions);
  card.append(top, copy);
  return card;
}

function renderAnimals() {
  $('#animal-list').replaceChildren(...state.animals.map(createAnimalCard));
  $('#story-count').textContent = state.animals.length;
  $('#empty-stories').hidden = state.animals.length > 0;
}

function preview(side) {
  const box = $(`#${side}-preview`);
  const newPhoto = state.photos[side];
  const source = newPhoto?.dataUrl || state.selected?.[`${side}Image`];
  const composite = Boolean(state.selected?.composite && !newPhoto);
  box.className = `photo-preview${composite ? ` composite ${side}` : ''}`;
  if (!source) { box.replaceChildren(el('span', '', `No ${side} photo yet`)); return; }
  const photo = el('img');
  photo.src = source;
  photo.alt = `${side === 'before' ? 'Before rescue' : 'After care'} preview`;
  box.replaceChildren(photo);
}

function openEditor(animal = null) {
  state.selected = animal;
  state.photos = {before: null, after: null};
  form.reset();
  const defaults = {name: '', species: 'dog', status: 'in-care', age: '', sex: '', location: '', summary: '', story: '', beforeLabel: 'Before rescue', afterLabel: 'After care', photoNote: ''};
  for (const [key, fallback] of Object.entries(defaults)) form.elements[key].value = animal?.[key] || fallback;
  form.elements.needs.value = (animal?.needs || []).join('\n');
  form.elements.timeline.value = (animal?.timeline || []).map(item => `${item.date} | ${item.title} | ${item.note}`).join('\n');
  form.elements.isDemo.checked = animal?.isDemo === true;
  $('#editor-title').textContent = animal ? `Edit ${animal.name}’s story` : 'Add a story';
  $('#editor-kicker').textContent = animal ? 'CARE CONTINUES' : 'A NEW CHAPTER';
  $('#composite-help').hidden = !animal?.composite;
  $('#editor').hidden = false;
  formMessage('');
  preview('before');
  preview('after');
  renderAnimals();
  $('#editor').scrollIntoView({behavior: 'smooth', block: 'start'});
  form.elements.name.focus({preventScroll: true});
}

function closeEditor() {
  if (state.busy) return;
  state.selected = null;
  state.photos = {before: null, after: null};
  $('#editor').hidden = true;
  renderAnimals();
}

async function choosePhoto(side, input) {
  const file = input.files[0];
  if (!file) { state.photos[side] = null; preview(side); return; }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
    input.value = '';
    state.photos[side] = null;
    preview(side);
    formMessage('Choose a JPG, PNG or WebP image smaller than 8 MB.', true);
    return;
  }
  try {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('The photo could not be read. Please choose it again.'));
      reader.readAsDataURL(file);
    });
    if (input.files[0] !== file) return;
    state.photos[side] = {dataUrl, uploadedUrl: null};
    preview(side);
    formMessage('Photo ready. Save the story to keep your changes.');
  } catch (error) { formMessage(error.message, true); }
}

function collectStory() {
  const data = new FormData(form);
  const result = {};
  for (const name of ['name', 'species', 'status', 'age', 'sex', 'location', 'summary', 'story', 'beforeLabel', 'afterLabel', 'photoNote']) result[name] = String(data.get(name) || '').trim();
  result.needs = String(data.get('needs') || '').split('\n').map(value => value.trim()).filter(Boolean);
  if (result.needs.length > 8 || result.needs.some(value => value.length > 200)) throw new Error('Use up to 8 care needs, with no more than 200 characters per line.');
  const lines = String(data.get('timeline') || '').split('\n').map(value => value.trim()).filter(Boolean);
  if (lines.length > 20) throw new Error('Keep the timeline to 20 updates or fewer.');
  result.timeline = lines.map((line, index) => {
    const parts = line.split('|').map(value => value.trim());
    if (parts.length < 3 || parts.slice(0, 3).some(value => !value)) throw new Error(`Timeline line ${index + 1}: use Date | Title | Update.`);
    const item = {date: parts[0], title: parts[1], note: parts.slice(2).join(' | ')};
    if (item.date.length > 60 || item.title.length > 120 || item.note.length > 1000) throw new Error(`Timeline line ${index + 1} is too long. Use a short date and title, and an update under 1,000 characters.`);
    return item;
  });
  result.isDemo = form.elements.isDemo.checked;
  if (!state.selected && (!state.photos.before || !state.photos.after)) throw new Error('Add both a before and an after photo.');
  if (state.selected?.composite && Boolean(state.photos.before) !== Boolean(state.photos.after)) throw new Error('Replace both photos together when changing this two-panel illustration.');
  result.composite = Boolean(state.selected?.composite && !state.photos.before && !state.photos.after);
  result.beforeImage = state.selected?.beforeImage || '';
  result.afterImage = state.selected?.afterImage || '';
  return result;
}

function setBusy(busy) {
  state.busy = busy;
  for (const control of form.elements) control.disabled = busy;
  $('#close-editor').disabled = busy;
  $('#add-story').disabled = busy;
  $('#save-story').textContent = busy ? 'Saving…' : 'Save story';
}

async function saveStory(event) {
  event.preventDefault();
  if (state.busy) return;
  let payload;
  try { payload = collectStory(); }
  catch (error) { formMessage(error.message, true); return; }
  const editingId = state.selected?.id;
  setBusy(true);
  try {
    for (const side of ['before', 'after']) {
      const photo = state.photos[side];
      if (!photo) continue;
      if (!photo.uploadedUrl) {
        formMessage(`Uploading the ${side} photo…`);
        const upload = await api('/api/admin/images', {method: 'POST', body: JSON.stringify({dataUrl: photo.dataUrl})});
        photo.uploadedUrl = upload.url;
      }
      payload[`${side}Image`] = photo.uploadedUrl;
    }
    formMessage('Saving this story…');
    const result = await api(editingId ? `/api/admin/animals/${encodeURIComponent(editingId)}` : '/api/admin/animals', {method: editingId ? 'PUT' : 'POST', body: JSON.stringify(payload)});
    if (editingId) state.animals = state.animals.map(animal => animal.id === editingId ? result.animal : animal);
    else state.animals.push(result.animal);
    setBusy(false);
    openEditor(result.animal);
    formMessage('Saved locally. Your updated story is now on the website.');
    notice(`${result.animal.name}’s story has been saved.`);
  } catch (error) { formMessage(error.message, true); }
  finally { setBusy(false); }
}

async function deleteStory(animal, button) {
  if (state.busy || !window.confirm(`Delete ${animal.name}’s story from this website? This removes the story record. Existing adoption inquiries will remain.`)) return;
  button.disabled = true;
  try {
    await api(`/api/admin/animals/${encodeURIComponent(animal.id)}`, {method: 'DELETE'});
    state.animals = state.animals.filter(item => item.id !== animal.id);
    if (state.selected?.id === animal.id) closeEditor();
    else renderAnimals();
    notice(`${animal.name}’s story was deleted locally.`);
  } catch (error) { notice(error.message, true); button.disabled = false; }
}

function createInquiryCard(inquiry) {
  const card = el('article', 'inquiry-card');
  const heading = el('div', 'inquiry-heading');
  const identity = el('div');
  identity.append(el('h3', '', inquiry.fullName), el('p', 'inquiry-for', `Interested in ${inquiry.animalName}`));
  if (inquiry.isDemo) identity.append(el('span', 'badge example', 'Practice inquiry'));
  const select = el('select');
  select.setAttribute('aria-label', `Inquiry status for ${inquiry.fullName}`);
  for (const value of ['new', 'contacted', 'closed']) { const option = el('option', '', value[0].toUpperCase() + value.slice(1)); option.value = value; select.append(option); }
  select.value = inquiry.status;
  heading.append(identity, select);
  const contact = el('p', 'inquiry-contact');
  const email = el('a', '', inquiry.email);
  email.href = `mailto:${encodeURIComponent(inquiry.email)}`;
  contact.append(email, el('br'), document.createTextNode(inquiry.city));
  const date = new Date(inquiry.createdAt);
  const dateText = Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString('en', {month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'});
  const feedback = el('p', 'inquiry-feedback');
  feedback.setAttribute('role', 'status');
  card.append(heading, contact, el('p', 'inquiry-detail-title', 'Experience with animals'), el('p', 'inquiry-detail', inquiry.experience || 'No experience details added.'), el('p', 'inquiry-detail-title', 'Their message'), el('p', 'inquiry-detail', inquiry.message), el('p', 'inquiry-date', `Received ${dateText}`), feedback);
  select.addEventListener('change', async () => {
    const previous = inquiry.status;
    select.disabled = true;
    feedback.textContent = 'Saving status…';
    feedback.classList.remove('error');
    try {
      const result = await api(`/api/admin/inquiries/${encodeURIComponent(inquiry.id)}`, {method: 'PATCH', body: JSON.stringify({status: select.value})});
      inquiry.status = result.inquiry.status;
      feedback.textContent = 'Status saved locally.';
    } catch (error) { select.value = previous; feedback.textContent = error.message; feedback.classList.add('error'); }
    finally { select.disabled = false; }
  });
  return card;
}

async function loadInquiries() {
  $('#refresh-inquiries').disabled = true;
  try {
    const result = await api('/api/admin/inquiries');
    state.inquiries = result.inquiries;
    $('#inquiry-list').replaceChildren(...state.inquiries.map(createInquiryCard));
    $('#inquiry-count').textContent = state.inquiries.length;
    $('#empty-inquiries').hidden = state.inquiries.length > 0;
  } finally { $('#refresh-inquiries').disabled = false; }
}

function showTab(name) {
  for (const current of ['stories', 'inquiries']) {
    const selected = name === current;
    $(`#${current}-tab`).classList.toggle('active', selected);
    $(`#${current}-tab`).setAttribute('aria-selected', String(selected));
    $(`#${current}-tab`).tabIndex = selected ? 0 : -1;
    $(`#${current}-panel`).hidden = !selected;
  }
  if (name === 'inquiries' && state.token) loadInquiries().catch(error => notice(error.message, true));
}

for (const name of ['stories', 'inquiries']) {
  const tab = $(`#${name}-tab`);
  tab.addEventListener('click', () => showTab(name));
  tab.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 'stories' : event.key === 'End' ? 'inquiries' : name === 'stories' ? 'inquiries' : 'stories';
    showTab(next); $(`#${next}-tab`).focus();
  });
}
$('#add-story').addEventListener('click', () => openEditor());
$('#close-editor').addEventListener('click', closeEditor);
$('#cancel-edit').addEventListener('click', closeEditor);
form.addEventListener('submit', saveStory);
for (const side of ['before', 'after']) $(`#${side}-file`).addEventListener('change', event => choosePhoto(side, event.target));
$('#refresh-inquiries').addEventListener('click', () => loadInquiries().then(() => notice('Inquiries are up to date.')).catch(error => notice(error.message, true)));
window.addEventListener('beforeunload', event => { if (state.busy) { event.preventDefault(); event.returnValue = ''; } });

async function init() {
  try {
    const session = await api('/api/admin/session');
    state.token = session.token;
    const animals = await api('/api/animals');
    state.animals = animals.animals;
    renderAnimals();
    $('#add-story').disabled = false;
    notice('Your stories are saved on this computer.');
    await loadInquiries();
  } catch (error) { notice(`The studio could not finish loading. ${error.message} Refresh the page to try again.`, true); }
}
init();
