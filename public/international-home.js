(() => {
  'use strict';

  const dialogs = {
    adoption: document.getElementById('international-adoption-dialog'),
    volunteer: document.getElementById('international-volunteer-dialog')
  };
  const returnActions = new Map();

  function resetForm(kind) {
    const form = document.getElementById(`international-${kind}-form`);
    if (form.hasAttribute('aria-busy')) return;
    form.reset();
    form.hidden = false;
    form.querySelector('[data-form-error]').textContent = '';
    document.getElementById(`${kind}-success`).hidden = true;
    dialogs[kind].scrollTop = 0;
  }

  function openDialog(kind, { opener, animalId, animalName, returnToStory } = {}) {
    const dialog = dialogs[kind];
    if (!dialog || dialog.open) return;
    const form = document.getElementById(`international-${kind}-form`);
    if (animalId && !form.hasAttribute('aria-busy')) {
      if (form.hidden && form.elements.animalId.value !== animalId) resetForm(kind);
      document.dispatchEvent(new CustomEvent('still-here:select-international-dog', { detail: { animalId, animalName } }));
    }
    returnActions.set(dialog, returnToStory || (() => {
      opener?.focus();
      opener?.scrollIntoView({ block: 'nearest' });
    }));
    dialog.showModal();
    dialog.scrollTop = 0;
    if (form.hidden) document.getElementById(`${kind}-success`).focus();
  }

  document.querySelectorAll('[data-international-open]').forEach(button => {
    button.addEventListener('click', () => openDialog(button.dataset.internationalOpen, { opener: button }));
  });
  document.addEventListener('still-here:international-adoption', event => openDialog('adoption', event.detail));

  document.querySelectorAll('[data-international-reset]').forEach(button => {
    button.addEventListener('click', () => {
      const kind = button.dataset.internationalReset;
      resetForm(kind);
      document.getElementById(`international-${kind}-form`).querySelector('input').focus();
    });
  });

  Object.values(dialogs).forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      const returnAction = returnActions.get(dialog);
      returnActions.delete(dialog);
      if (!document.querySelector('dialog[open]')) returnAction?.();
    });
  });

  function openLinkedForm() {
    const kind = { '#international-adoption': 'adoption', '#flight-volunteer': 'volunteer' }[location.hash];
    if (!kind) return;
    document.getElementById('international').scrollIntoView();
    openDialog(kind, { opener: document.querySelector(`[data-international-open="${kind}"]`) });
    history.replaceState(null, '', '#international');
  }
  window.addEventListener('hashchange', openLinkedForm);
  openLinkedForm();
})();
