// Small helpers used by every screen.
const $ = selector => document.querySelector(selector);
const main = $('main');
const modal = $('dialog');

const esc = s =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const button = (text, onclick, className = '', disabled = false) =>
  '<button class="' + className + '" onclick="' + onclick + '" ' + (disabled ? 'disabled' : '') + '>' + text + '</button>';

const box = (html, className = 'pair') => '<div class="' + className + '">' + html + '</div>';

const img = (id, className = '') => '<img class="' + className + '" alt="" src="' + IMAGES[id] + '">';

function shuffle(items) {
  const a = [...items];
  for (let j = a.length - 1; j > 0; j--) {
    const k = Math.floor(Math.random() * (j + 1));
    [a[k], a[j]] = [a[j], a[k]];
  }
  return a;
}

const arabic = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

// A short bell made by the browser, so no sound file is needed.
let audio;
function wakeSound() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  } catch {}
}
// Phones allow sound only after a touch, and the bell rings from a timer, so every touch prepares it.
document.addEventListener('click', wakeSound, true);

function ring() {
  wakeSound();
  try {
    [880, 660].forEach((hz, i) => {
      const at = audio.currentTime + i * 0.28;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.value = hz;
      volume.gain.setValueAtTime(0.35, at);
      volume.gain.exponentialRampToValueAtTime(0.001, at + 0.6);
      tone.connect(volume).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 0.6);
    });
  } catch {}
}
