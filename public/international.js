const countryCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
const regionNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
const destinations = countryCodes.map(code => ({ code, name: regionNames?.of(code) || code })).sort((a, b) => a.name.localeCompare(b.name, 'en'));

document.querySelectorAll('.country-select').forEach(select => {
  const fragment = document.createDocumentFragment();
  destinations.forEach(({ code, name }) => {
    const option = document.createElement('option');
    option.value = code;
    option.textContent = name;
    fragment.append(option);
  });
  select.append(fragment);
});

const departureDate = document.getElementById('volunteer-date');
departureDate.min = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

document.addEventListener('still-here:select-international-dog', event => {
  const select = document.getElementById('adopt-animal');
  const { animalId, animalName } = event.detail;
  if (![...select.options].some(option => option.value === animalId)) {
    // The original story can open before the second animal request finishes.
    const option = document.createElement('option');
    option.value = animalId;
    option.textContent = `${animalName} — eligibility to be reviewed`;
    select.append(option);
  }
  select.value = animalId;
});

document.querySelectorAll('.airport-input').forEach(input => {
  input.addEventListener('input', () => { input.value = input.value.toUpperCase(); });
});

async function loadDogs() {
  const select = document.getElementById('adopt-animal');
  const note = document.getElementById('adopt-animal-note');
  try {
    const response = await fetch('/api/animals');
    if (!response.ok) throw new Error('Unable to load rescue stories');
    const result = await response.json();
    const animals = Array.isArray(result) ? result : result.animals;
    if (!Array.isArray(animals)) throw new Error('Unable to load rescue stories');
    animals.filter(animal => animal.species === 'dog' && !animal.isDemo && animal.status !== 'adopted').forEach(animal => {
      if ([...select.options].some(option => option.value === animal.id)) return;
      const option = document.createElement('option');
      option.value = animal.id;
      option.textContent = `${animal.name} — eligibility to be reviewed`;
      select.append(option);
    });
  } catch {
    note.textContent = 'Rescue stories are unavailable right now. You can still register general interest. Availability and travel readiness are reviewed personally.';
  }
}
loadDogs();

document.querySelectorAll('form[data-endpoint]').forEach(form => {
  let submitting = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitting || !form.reportValidity()) return;
    submitting = true;
    const error = form.querySelector('[data-form-error]');
    const button = form.querySelector('button[type="submit"]');
    const buttonContents = button.innerHTML;
    error.textContent = '';
    button.disabled = true;
    button.textContent = 'Saving your interest…';
    form.setAttribute('aria-busy', 'true');

    const values = Object.fromEntries(new FormData(form).entries());
    values.consent = form.elements.consent.checked;
    values.requirementsAccepted = form.elements.requirementsAccepted.checked;

    try {
      const response = await fetch(form.dataset.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : typeof result.message === 'string' ? result.message : 'Your interest could not be saved. Please check your details and try again.');
      if (!result.id) throw new Error('The website did not return a reference. I could not confirm your submission; please check with the rescue organizer before submitting again.');
      const success = document.getElementById(`${form.dataset.kind}-success`);
      success.querySelector('[data-reference]').textContent = `Your reference: ${result.id}`;
      form.hidden = true;
      success.hidden = false;
      const dialog = form.closest('dialog');
      if (!dialog || dialog.open) {
        success.focus();
        success.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      }
    } catch (failure) {
      error.textContent = failure instanceof TypeError ? 'The connection was interrupted, so your submission could not be confirmed. Please check with the rescue organizer before submitting again.' : failure.message;
      error.tabIndex = -1;
      if (!form.closest('dialog') || form.closest('dialog').open) error.focus();
    } finally {
      submitting = false;
      button.disabled = false;
      button.innerHTML = buttonContents;
      form.removeAttribute('aria-busy');
    }
  });
});
