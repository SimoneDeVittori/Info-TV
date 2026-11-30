// The December plan's CSS animation is the playback clock.
let context;
let recording;
let loading;
let playing;
let scene;

function audioContext() {
 if (!context) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (Audio) {
   try { context = new Audio(); } catch { return; }
  }
 }
 return context;
}

function unlock() {
 const audio = audioContext();
 if (audio && audio.state !== 'running') audio.resume().catch(() => {});
}

function prepare() {
 const audio = audioContext();
 if (!audio || recording || loading) return;
 loading = fetch(new URL('./elf-chime.wav?v=20261130-campanelle', import.meta.url))
  .then(response => {
   if (!response.ok) throw new Error('Chime unavailable');
   return response.arrayBuffer();
  })
  .then(data => audio.decodeAudioData(data))
  .then(buffer => { recording = buffer; })
  .catch(() => {})
  .finally(() => { loading = null; });
}

function stop() {
 if (playing) {
  playing.stop();
  playing = null;
  scene = null;
 }
}

// Also catches the login gesture before the rotating dashboard opens.
for (const event of ['click','keydown','touchend']) {
 document.addEventListener(event, unlock, {capture:true, passive:true});
}

document.addEventListener('animationstart', event => {
 const target = event.target;
 if (event.animationName === 'decorate-plan-tree' && target.matches('.elf-journey')) {
  prepare();
  return;
 }
 if (event.animationName !== 'place-elf-light' || !target.matches('.elf-lights-on')) return;
 const screen = target.closest('.plan.screen.active');
 if (!screen || document.hidden || !recording || context.state !== 'running') return;
 stop();
 const source = context.createBufferSource();
 source.buffer = recording;
 source.connect(context.destination);
 source.onended = () => {
  source.disconnect();
  if (playing === source) { playing = null; scene = null; }
 };
 playing = source;
 scene = screen;
 source.start();
});

document.addEventListener('animationcancel', event => {
 if (scene && event.animationName === 'decorate-plan-tree' && scene.contains(event.target)) stop();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
window.addEventListener('pagehide', stop);
