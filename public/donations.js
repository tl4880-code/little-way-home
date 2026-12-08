(() => {
  const form = document.querySelector('#donation-form');
  if (!form) return;

  const presets = form.querySelector('#donation-presets');
  const customWrap = form.querySelector('#donation-custom-wrap');
  const customInput = form.querySelector('#donation-custom');
  const summary = form.querySelector('#donation-summary');
  const error = form.querySelector('#donation-error');
  const submit = form.querySelector('#donation-submit');
  const currency = document.querySelector('#donation-currency');
  const paymentNote = document.querySelector('#donation-payment-note');
  const status = document.querySelector('#donation-status');
  if (!presets || !customWrap || !customInput || !summary || !error || !submit) return;

  const money = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    currencyDisplay: 'code',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const presetValues = new Set(['5', '10', '15', '20']);
  let customWasBlurred = false;

  // This is an amount picker only. Payments stay unavailable until an account is connected.
  submit.disabled = true;
  submit.textContent = 'Donations opening soon';
  if (currency) currency.textContent = 'USD';
  if (status) status.textContent = 'Coming soon';
  if (paymentNote) {
    paymentNote.textContent = 'Online donations are not available yet. Thank you for wanting to help.';
  }
  customInput.maxLength = 8;
  form.noValidate = true;

  function parseAmount(value) {
    const text = value.trim();
    if (!/^(?:0|[1-9]\d{0,4})(?:\.\d{1,2})?$/.test(text)) return null;
    const [whole, fraction = ''] = text.split('.');
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    return cents >= 1 && cents <= 9999999 ? cents : null;
  }

  function showError(message) {
    error.textContent = message;
    customInput.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function updateAmount({ showValidation = false } = {}) {
    const selected = form.querySelector('input[name="donationAmount"]:checked');
    const isCustom = selected?.value === 'custom';
    customWrap.hidden = !isCustom;
    customInput.disabled = !isCustom;
    const rawAmount = isCustom ? customInput.value : selected?.value;
    const cents = isCustom || presetValues.has(rawAmount) ? parseAmount(rawAmount || '') : null;

    if (cents !== null) {
      summary.textContent = `Your selected amount: ${money.format(cents / 100)}.`;
      showError('');
      return;
    }

    summary.textContent = isCustom ? 'Choose your own amount in USD.' : 'Choose an amount in USD.';
    const message = isCustom && showValidation
      ? 'Enter an amount from USD 0.01 to USD 99,999.99, using up to two decimal places.'
      : '';
    showError(message);
  }

  presets.addEventListener('change', () => {
    customWasBlurred = false;
    updateAmount();
  });

  customInput.addEventListener('input', () => {
    updateAmount({ showValidation: customWasBlurred });
  });

  customInput.addEventListener('blur', () => {
    customWasBlurred = true;
    updateAmount({ showValidation: true });
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    updateAmount({ showValidation: true });
  });

  form.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    updateAmount({ showValidation: true });
  });

  updateAmount();
})();
