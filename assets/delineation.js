(() => {
  const selector = document.querySelector('#mode');
  const label = document.querySelector('#direction');
  const plots = document.querySelectorAll('[data-distribution]');
  if (!selector || !label || plots.length !== 2) return;
  const refresh = () => {
    const mode = selector.querySelector(':checked').value;
    for (const plot of plots) plot.hidden = plot.dataset.distribution !== mode;
    label.textContent = mode === 'signed'
      ? 'Negative values indicate early estimates.'
      : 'Absolute errors measure distance from the reference, regardless of direction.';
  };
  refresh();
  selector.hidden = false;
  selector.addEventListener('change', refresh);
  window.addEventListener('pageshow', refresh);
})();
