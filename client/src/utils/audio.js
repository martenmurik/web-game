export function stopAudio(audio) {
  audio.pause();
  audio.currentTime = 0;
}

export function startManualLoop(audio, durationMs) {
  stopManualLoop(audio); // clear any existing loop for this audio

  audio._isLooping = true;
  audio.currentTime = 0;
  audio.play().catch((err) => {
    if (err.name !== "AbortError") {
      console.error("Audio play failed:", err);
    }
  });
  const loop = () => {
    if (!audio._isLooping) return;
    audio.currentTime = 0;
    audio.play().catch((err) => {
      if (err.name !== "AbortError") {
        console.error("Audio play failed:", err);
      }
    });
    audio._loopTimer = setTimeout(loop, durationMs);
  };

  audio._loopTimer = setTimeout(loop, durationMs);
}

export function stopManualLoop(audio) {
  audio._isLooping = false;
  if (audio._loopTimer) {
    clearTimeout(audio._loopTimer);
    audio._loopTimer = null;
  }
  audio.pause();
  audio.currentTime = 0;
}

export function fadeIn(audio) {
  let vol = 0;
  audio.volume = 0;
  const step = () => {
    vol += 0.005;
    if (vol >= 0.5) {
      audio.volume = 0.5;
    } else {
      audio.volume = vol;
      requestAnimationFrame(step);
    }
  };
  requestAnimationFrame(step);
}

export function fadeOut(audio) {
  let vol = audio.volume;
  const step = () => {
    vol -= 0.01;
    if (vol <= 0) {
      audio.pause();
      audio.currentTime = 0;
    } else {
      audio.volume = vol;
      requestAnimationFrame(step);
    }
  };
  requestAnimationFrame(step);
}
