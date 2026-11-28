// Start times follow the map and chart animation clock, in milliseconds.
const soundCues = {
  1: [["01", 170, 0.78]],
  2: [["07", 1120, 1]],
  4: [["02", 120, 1]],
  5: [["03", 820, 1]],
  6: [["03", 820, 1]],
  7: [["04", 10, 1.14]],
  8: [["03", 820, 1]],
  9: [["03", 820, 1]],
  10: [["05", 250, 1]],
  14: [["05", 250, 1]],
  18: [["06", 420, 1]],
  19: [["02", 120, 1]],
  20: [["07", 910, 1]],
  21: [["03", 210, 1.08]],
  23: [
    ["08", 60, 1.08],
    ["09", 960, 0.94],
  ],
  24: [["09", 1400, 0.94]],
  25: [["06", 550, 1]],
  26: [["06", 550, 1]],
  27: [["06", 550, 1]],
  28: [["07", 920, 1]],
  29: [["06", 550, 1]],
  30: [["10", 1050, 0.85]],
};

function createCueAudio(assets, buttonAssets, { isEnabled, onStateChange }) {
  const sampleRate = 24000;
  const clips = new Map();
  let context,
    master,
    voice,
    buttonVoice,
    events = [],
    listenFrom = 0;
  const buttonClips = new Map();
  // Map UI actions to the five supplied button click recordings.
  const buttonSoundMap = {
    next: "next",
    previous: "previous",
    pause: "pauseResume",
    resume: "pauseResume",
    start: "secondary",
    chapter: "secondary",
    replay: "secondary",
    fullscreen: "secondary",
    shrink: "secondary",
    sound: "secondary",
    notes: "tertiary",
    closeNotes: "tertiary",
    state: "tertiary",
  };

  async function enable() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) throw Error("Web Audio is unavailable");
      context = new AudioContext();
      context.addEventListener("statechange", onStateChange);
      master = context.createGain();
      master.gain.value = 0.84;
      master.connect(context.destination);
    }
    if (context.state !== "running") await context.resume();
    return context.state === "running";
  }

  function decodePcm(b64) {
    const pcm = atob(b64);
    const buffer = context.createBuffer(1, pcm.length / 2, sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const value = pcm.charCodeAt(i * 2) | (pcm.charCodeAt(i * 2 + 1) << 8);
      samples[i] = ((value << 16) >> 16) / 32768;
    }
    return buffer;
  }

  function load(id) {
    if (clips.has(id)) return clips.get(id);
    const buffer = decodePcm(assets[id]);
    clips.set(id, buffer);
    return buffer;
  }

  function stop(fade = 0.042) {
    if (!voice) return;
    const { source, level } = voice;
    voice = null;
    const now = context.currentTime;
    const gain = level.gain;
    if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
    else {
      const instantaneous = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(instantaneous, now);
    }
    gain.linearRampToValueAtTime(0, now + fade);
    source.stop(now + fade + 0.008);
  }

  function stopButton() {
    if (!buttonVoice) return;
    const { source, level } = buttonVoice;
    buttonVoice = null;
    const now = context.currentTime;
    level.gain.setTargetAtTime(0, now, 0.004);
    source.stop(now + 0.02);
  }

  function playButton(action) {
    const soundKey = buttonSoundMap[action];
    if (
      context?.state !== "running" ||
      document.hidden ||
      !soundKey ||
      !buttonAssets?.[soundKey]
    )
      return;
    stopButton();
    let buffer = buttonClips.get(soundKey);
    if (!buffer) {
      buffer = decodePcm(buttonAssets[soundKey]);
      buttonClips.set(soundKey, buffer);
    }
    const source = context.createBufferSource(),
      level = context.createGain();
    source.buffer = buffer;
    source.connect(level);
    level.connect(master);
    const current = { source, level };
    buttonVoice = current;
    source.onended = () => {
      if (buttonVoice === current) buttonVoice = null;
      source.disconnect();
      level.disconnect();
    };
    source.start();
  }

  function begin(cueNumber) {
    stop();
    events = soundCues[cueNumber] ?? [];
    listenFrom = 0;
  }

  function sync(ms, paused) {
    if (
      !isEnabled() ||
      context?.state !== "running" ||
      paused ||
      document.hidden
    ) {
      stop(0.023);
      return;
    }
    const event = events.findLast(
      ([, start]) => start >= listenFrom && start <= ms,
    );
    if (!event) {
      stop();
      return;
    }
    const [id, start, rate] = event;
    const buffer = load(id);
    const offset = ((ms - start) * rate) / 1000;
    if (offset >= buffer.duration) {
      stop();
      return;
    }
    const now = context.currentTime;
    if (voice?.event === event) {
      const expected = voice.offset + (now - voice.time) * rate;
      if (Math.abs(expected - offset) < 0.15) return;
    }
    if ((buffer.duration - offset) / rate < 0.042) return;
    stop();
    const source = context.createBufferSource(),
      level = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(level);
    level.connect(master);
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(1, now + 0.009);
    const playing = { source, level, event, time: now, offset };
    voice = playing;
    source.onended = () => {
      if (voice === playing) voice = null;
      source.disconnect();
      level.disconnect();
    };
    source.start(now, offset);
  }

  return {
    get ready() {
      return context?.state === "running";
    },
    enable,
    begin,
    sync,
    playButton,
    listenFrom(ms) {
      listenFrom = ms;
    },
    silence() {
      stop(0.02);
      stopButton();
    },
  };
}
export { createCueAudio };
