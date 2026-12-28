(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const number = x => Math.abs(x) < 0.0005 ? '0.000' : x.toFixed(3).replace('-', '−');
  const at = (el, x, y) => {
    el.setAttribute('cx', x);
    el.setAttribute('cy', y);
  };
  function bind(input, update) {
    input.addEventListener('input', update);
    update();
    input.hidden = false;
  }
  const time = byId('time-ms');
  const samples = JSON.parse(byId('electrodes').dataset.potentials);
  bind(time, () => {
    const t = +time.value;
    const [ra, ll] = samples[t - 100];
    const x = 60 + (t - 100) * 1.54;
    byId('sample-cursor').setAttribute('d', 'M' + x + ' 26V160 M' + x + ' 218V352');
    [ra, ll, ll - ra].forEach((value,i) => {
      byId('mv-' + i).textContent = number(value) + ' mV';
      at(byId('point-' + i), x, (i < 2 ? 69 : 261) - 108 * value);
    });
    byId('time-stamp').textContent = t + ' ms';
    const info = t + ' milliseconds, right arm ' + number(ra) + ', left leg ' +
      number(ll) + ', lead II ' + number(ll - ra) + ' millivolts';
    time.setAttribute('aria-valuetext', info);
    byId('ecg-info').textContent = 'Dashed line for RA, solid line for LL. At ' + info + '.';
  });
  const rank = byId('ranking');
  const sums = JSON.parse(rank.dataset.sums);
  const weight = byId('weight');
  bind(weight, () => {
    const w = +weight.value;
    const [k, g] = sums.map(([a, b]) => Math.sqrt((a + w * b) / (+rank.dataset.n * (8 + 4*w))));
    const x = 60 + 462*w;
    const delta = k - g;
    const y = 147 - 46*delta;
    at(byId('delta-point'), x, y);
    byId('weight-cursor').setAttribute('d', 'M' + x + ' ' + y + 'V270');
    byId('w-value').textContent = w.toFixed(2);
    byId('r-k').textContent = number(k) + ' µV';
    byId('r-g').textContent = number(g) + ' µV';
    byId('r-d').textContent = (delta > 0 ? '+' : '') + number(delta) + ' µV';
    weight.setAttribute('aria-valuetext',w.toFixed(2) + ', KCL 01 ' + number(k) +
      ', Gerach ' + number(g) + ', difference ' + number(delta) + ' microvolts');
  });
})();
