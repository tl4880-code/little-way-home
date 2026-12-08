(() => {
  const destination = { '#adopt': '#international-adoption', '#volunteer': '#flight-volunteer' }[location.hash] || '#international';
  location.replace('/' + destination);
})();
