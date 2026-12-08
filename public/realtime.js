(() => {
  'use strict';

  const grid = document.getElementById('care-grid');
  if (!grid) return;

  const connection = document.getElementById('care-connection');
  const connectionLabel = document.getElementById('care-connection-label');
  const visitorLabel = document.getElementById('care-visitors');
  const feedback = document.getElementById('care-feedback');
  const activity = document.getElementById('care-activity');
  const cards = new Map();
  const sentiments = {
    love: { label: 'Send love', symbol: '♡', recent: 'A little love for' },
    cheering: { label: 'Cheering you on', symbol: '✳', recent: 'Cheering on' },
    home: { label: 'Hope you find home', symbol: '⌂', recent: 'Hoping for a home for' }
  };
  let connected = false;
  let receivedState = false;
  let pending = false;
  let cooldownUntil = 0;
  let cooldownTimer;
  let previousActivity = '';

  function announce(message, isError = false) {
    feedback.textContent = message;
    feedback.dataset.error = String(isError);
  }

  function updateControls() {
    const unavailable = !connected || !receivedState || pending || Date.now() < cooldownUntil;
    for (const card of cards.values()) {
      for (const button of card.buttons) button.disabled = unavailable;
    }
  }

  function markConnection(isConnected, message) {
    connected = isConnected;
    connection.dataset.connected = String(isConnected && receivedState);
    connectionLabel.textContent = message;
    if (!isConnected) visitorLabel.textContent = 'Waiting to reconnect';
    updateControls();
  }

  if (typeof window.io !== 'function') {
    connectionLabel.textContent = 'Live room unavailable';
    visitorLabel.textContent = 'Please try again later';
    grid.textContent = '';
    const notice = document.createElement('p');
    notice.className = 'care-empty';
    notice.textContent = 'Live encouragement is taking a little break. You can still explore their stories and adoption options.';
    grid.append(notice);
    grid.setAttribute('aria-busy', 'false');
    return;
  }

  const socket = window.io();

  function sendCare(animalId, kind) {
    if (!connected || !receivedState || pending || Date.now() < cooldownUntil) return;
    const card = cards.get(animalId);
    if (!card || !sentiments[kind]) return;

    pending = true;
    const name = card.title.textContent;
    announce(`Sending a little encouragement to ${name}…`);
    updateControls();

    // The server saves the reaction and shares one fresh state with every open page.
    socket.timeout(8000).emit('care:send', { animalId, kind }, (error, result) => {
      pending = false;
      cooldownUntil = Date.now() + 2200;
      clearTimeout(cooldownTimer);
      cooldownTimer = setTimeout(updateControls, 2250);
      if (error) {
        announce('We could not confirm your hello. Check the count before trying again.', true);
      } else if (!result || result.ok !== true) {
        announce(typeof result?.error === 'string' ? result.error.slice(0, 300) : 'That hello could not be saved. Please try again.', true);
      } else {
        announce(`A little encouragement for ${name}, shared with everyone here. Thank you!`);
      }
      updateControls();
    });
  }

  function createCard(animal) {
    const element = document.createElement('article');
    element.className = 'care-card';
    element.dataset.animalId = animal.id;
    const top = document.createElement('div');
    top.className = 'care-card-top';
    const title = document.createElement('h3');
    const stamp = document.createElement('span');
    stamp.className = 'care-stamp';
    stamp.setAttribute('aria-hidden', 'true');
    stamp.textContent = '♡';
    top.append(title, stamp);

    const countLabel = document.createElement('p');
    countLabel.className = 'care-total';
    const count = document.createElement('span');
    count.className = 'care-total-number';
    const countDescription = document.createElement('span');
    countLabel.append(count, countDescription);

    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'care-buttons';
    buttonGroup.setAttribute('role', 'group');
    const buttons = [];
    for (const [kind, sentiment] of Object.entries(sentiments)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'care-button';
      button.dataset.careKind = kind;
      button.disabled = true;
      const symbol = document.createElement('span');
      symbol.className = 'care-button-symbol';
      symbol.setAttribute('aria-hidden', 'true');
      symbol.textContent = sentiment.symbol;
      const label = document.createElement('span');
      label.textContent = sentiment.label;
      button.append(symbol, label);
      button.addEventListener('click', () => sendCare(animal.id, kind));
      buttons.push(button);
      buttonGroup.append(button);
    }
    element.append(top, countLabel, buttonGroup);
    return { element, title, count, countDescription, buttonGroup, buttons };
  }

  function renderActivity(recent) {
    const visible = recent.filter(event => event && sentiments[event.kind] && typeof event.animalName === 'string').slice(0, 5);
    const signature = JSON.stringify(visible.map(event => [event.id, event.animalName, event.kind]));
    if (signature === previousActivity) return null;
    previousActivity = signature;
    const fragment = document.createDocumentFragment();
    for (const event of visible) {
      const item = document.createElement('li');
      const symbol = document.createElement('span');
      symbol.className = 'care-activity-symbol';
      symbol.setAttribute('aria-hidden', 'true');
      symbol.textContent = sentiments[event.kind].symbol;
      const words = document.createElement('span');
      words.textContent = `${sentiments[event.kind].recent} ${event.animalName}`;
      item.append(symbol, words);
      fragment.append(item);
    }
    if (!visible.length) {
      const empty = document.createElement('li');
      empty.className = 'care-empty';
      empty.textContent = 'The next kind hello could be yours.';
      fragment.append(empty);
    }
    activity.replaceChildren(fragment);
    return visible[0] || null;
  }

  socket.on('connect', () => {
    receivedState = false;
    markConnection(true, 'Joining the room…');
  });

  socket.on('disconnect', () => {
    receivedState = false;
    markConnection(false, 'Reconnecting…');
    announce('The live room disconnected. Reconnecting automatically; the last shared counts are still shown.');
  });

  socket.on('connect_error', () => {
    receivedState = false;
    markConnection(false, 'Reconnecting…');
    const loading = document.getElementById('care-loading');
    if (loading) loading.textContent = 'The live room is reconnecting. Your rescue stories are still here.';
    announce('The live room is unavailable right now. We will try to reconnect automatically.');
  });

  socket.on('care:state', state => {
    if (!state || !Array.isArray(state.animals)) return;
    const wasReady = receivedState;
    receivedState = true;
    markConnection(socket.connected, 'Live together');
    const visitors = Number.isSafeInteger(state.visitors) && state.visitors >= 0 ? state.visitors : 0;
    visitorLabel.textContent = `${visitors} ${visitors === 1 ? 'page' : 'pages'} here now`;
    const animals = state.animals.filter(animal => animal && typeof animal.id === 'string' && typeof animal.name === 'string');
    const ids = new Set(animals.map(animal => animal.id));

    document.getElementById('care-loading')?.remove();
    document.getElementById('care-no-animals')?.remove();
    for (const [id, card] of cards) {
      if (!ids.has(id)) {
        card.element.remove();
        cards.delete(id);
      }
    }
    for (const animal of animals) {
      let card = cards.get(animal.id);
      if (!card) {
        card = createCard(animal);
        cards.set(animal.id, card);
        grid.append(card.element);
      }
      // Keep card and button nodes in place so updates never move keyboard focus.
      card.title.textContent = animal.name;
      const total = Number.isSafeInteger(animal.total) && animal.total >= 0 ? animal.total : 0;
      card.count.textContent = total.toLocaleString();
      card.countDescription.textContent = total === 1 ? 'kind hello' : 'kind hellos';
      card.buttonGroup.setAttribute('aria-label', `Send encouragement to ${animal.name}`);
      for (const button of card.buttons) {
        button.setAttribute('aria-label', `${sentiments[button.dataset.careKind].label} — ${animal.name}`);
      }
    }
    if (!animals.length) {
      const empty = document.createElement('p');
      empty.id = 'care-no-animals';
      empty.className = 'care-empty';
      empty.textContent = 'New rescue stories will join this space soon.';
      grid.append(empty);
    }
    grid.setAttribute('aria-busy', 'false');
    const newActivity = renderActivity(Array.isArray(state.recent) ? state.recent : []);
    updateControls();
    if (!wasReady && !pending) announce('You’re connected. Send a little encouragement and see it arrive together.');
    else if (newActivity && !pending) announce(`${sentiments[newActivity.kind].recent} ${newActivity.animalName}, from someone here.`);
  });
})();
