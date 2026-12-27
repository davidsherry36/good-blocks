const SOUND_KEY = "gb-stone-sound";

let audio: AudioContext | null = null;
let unlocked = false;
let hapticSwitch: HTMLInputElement | null = null;

function soundOn() {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(SOUND_KEY) !== "off";
}

export function stoneSoundEnabled() {
  return soundOn();
}

export function setStoneSoundEnabled(on: boolean) {
  window.localStorage.setItem(SOUND_KEY, on ? "on" : "off");
}

function context() {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  audio ??= new Ctor();
  return audio;
}

function ensureHapticSwitch() {
  if (typeof document === "undefined" || hapticSwitch) return hapticSwitch;
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.setAttribute("aria-hidden", "true");
  input.tabIndex = -1;
  input.style.cssText = "position:fixed;left:-40px;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;";
  document.body.appendChild(input);
  hapticSwitch = input;
  return input;
}

export function unlockStoneFeel() {
  if (unlocked || typeof window === "undefined") return;
  unlocked = true;
  const ctx = context();
  if (ctx?.state === "suspended") void ctx.resume();
  ensureHapticSwitch();
}

function vibrateStone() {
  try {
    navigator.vibrate?.([12, 24, 18]);
  } catch {
    // Vibration is optional.
  }
  const toggle = ensureHapticSwitch();
  if (!toggle) return;
  try {
    toggle.checked = !toggle.checked;
    toggle.dispatchEvent(new Event("change", { bubbles: true }));
  } catch {
    // iOS switch haptics are optional.
  }
}

function playClack(weight: number) {
  const ctx = context();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume();
  const now = ctx.currentTime;
  const thud = ctx.createOscillator();
  const thudGain = ctx.createGain();
  thud.type = "sine";
  thud.frequency.setValueAtTime(92, now);
  thud.frequency.exponentialRampToValueAtTime(48, now + 0.16);
  thudGain.gain.setValueAtTime(0.0001, now);
  thudGain.gain.exponentialRampToValueAtTime(0.18 * weight, now + 0.012);
  thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  thud.connect(thudGain).connect(ctx.destination);
  thud.start(now);
  thud.stop(now + 0.24);

  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1400;
  filter.Q.value = 0.9;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.09 * weight, now + 0.006);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
  src.connect(filter).connect(noiseGain).connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.1);

  const click = ctx.createOscillator();
  const clickGain = ctx.createGain();
  click.type = "triangle";
  click.frequency.setValueAtTime(620, now);
  click.frequency.exponentialRampToValueAtTime(240, now + 0.05);
  clickGain.gain.setValueAtTime(0.0001, now);
  clickGain.gain.exponentialRampToValueAtTime(0.05 * weight, now + 0.004);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  click.connect(clickGain).connect(ctx.destination);
  click.start(now);
  click.stop(now + 0.08);
}

export function playStoneTap() {
  unlockStoneFeel();
  vibrateStone();
  if (soundOn()) playClack(0.72);
}

export function playStoneLand() {
  unlockStoneFeel();
  vibrateStone();
  if (soundOn()) playClack(1);
}
