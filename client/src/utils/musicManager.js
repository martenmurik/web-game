import lobbyMusic from "/assets/lobbyMusic.wav?url";
import gameMusic from "/assets/gameMusic.mp3?url";

let audio;

export function playLobbyMusic() {
  if (!audio) {
    audio = new Audio(lobbyMusic);
    audio.loop = true;
    audio.volume = 0; // start silent
  }
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

export function playGameMusic(volume) {
  if (!audio) {
    audio = new Audio(gameMusic);
    audio.loop = true;
    audio.volume = volume;
  }
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

export function stopMusic() {
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
    audio = null;
  }
}

export function fadeInMusic() {
  if (audio) {
    let vol = 0;
    const step = () => {
      vol += 0.01;
      if (vol >= 0.5) {
        audio.volume = 0.5;
      } else {
        audio.volume = vol;
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  }
}
