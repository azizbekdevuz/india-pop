import { createCueAudio } from "./player.js";
import { $ } from "../shared/dom.js";
import { cueTime } from "../presentation/controller.js";
import AUDIO_ASSETS from "../assets/sound-effects.json" with { type: "json" };
import BUTTON_ASSETS from "../assets/button-sounds.json" with { type: "json" };
const cueAudio = createCueAudio(AUDIO_ASSETS, BUTTON_ASSETS, {
  isEnabled: () => soundWanted,
  onStateChange: refreshSoundControl,
});

let soundWanted = true,
  soundAttempted = false,
  unlocking = null;

function refreshSoundControl() {
  const blocked =
    soundWanted && soundAttempted && !cueAudio.ready && !unlocking;
  const button = $("sound");
  button.textContent = blocked
    ? "Enable sound"
    : soundWanted
      ? "Sound on"
      : "Sound off";
  button.setAttribute("aria-pressed", String(soundWanted && !blocked));
  $("sound-status").textContent = blocked
    ? "Audio is blocked. Allow sound for this page or check device settings, then select Enable sound."
    : "";
}

function unlockSound() {
  if (!soundWanted || cueAudio.ready) return Promise.resolve(cueAudio.ready);
  if (unlocking) return unlocking;
  soundAttempted = true;
  // A browser can leave resume pending when playback is disallowed.
  let timer;
  unlocking = Promise.race([
    cueAudio.enable().catch(() => false),
    new Promise((resolve) => {
      timer = setTimeout(() => resolve(false), 750);
    }),
  ]).finally(() => {
    clearTimeout(timer);
    unlocking = null;
    refreshSoundControl();
  });
  return unlocking;
}

function feedback(action) {
  if (soundWanted && cueAudio.ready) cueAudio.playButton(action);
}

async function toggleSound() {
  if (soundWanted && (!soundAttempted || cueAudio.ready || unlocking)) {
    soundWanted = false;
    cueAudio.silence();
    refreshSoundControl();
    return;
  }
  soundWanted = true;
  cueAudio.listenFrom(cueTime);
  const ready = await unlockSound();
  refreshSoundControl();
  if (ready && soundWanted) cueAudio.playButton("sound");
}
export { cueAudio, feedback, toggleSound, unlockSound };
