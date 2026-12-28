(() => {
  'use strict';
  const fig = document.querySelector('#projection');
  if (!fig) return;
  const samples = JSON.parse(fig.dataset.samples);
  const input = fig.querySelector('#view-angle');
  const trace = fig.querySelector('#projection-trace');
  const dot = fig.querySelector('#projection-dot');
  const target = samples.find(([time]) => time === 202);
  function project() {
    const degrees = Number(input.value);
    const alpha = degrees * Math.PI / 180;
    const c = Math.cos(alpha), s = Math.sin(alpha);
    const voltage = ([, u, v]) => u * c + v * s;
    const y = mv => (157 - 64 * mv).toFixed(2);
    const mv = voltage(target);
    const value = mv.toFixed(3);
    const info = value + ' millivolts at 202 milliseconds';
    trace.setAttribute('points', samples.map(sample =>
      (43 + (sample[0] - 150) * 1.6).toFixed(2) + ',' + y(voltage(sample))).join(' '));
    dot.setAttribute('cy', y(mv));
    fig.querySelector('#angle-value').textContent = degrees + '°';
    fig.querySelector('#proj-value').textContent = (mv < 0 ? '−' : '+') + Math.abs(mv).toFixed(3) + ' mV at 202 ms';
    const angle = degrees + (degrees === 1 ? ' degree' : ' degrees');
    input.setAttribute('aria-valuetext', angle + ', ' + info);
    fig.querySelector('#sig-desc').textContent = 'At ' + angle + ' the projected voltage is ' + info + '.';
  }
  input.addEventListener('input', project);
  project();
  fig.querySelector('.rotation').hidden = false;
})();
