// Studio-grade Web Audio API pipeline for stable, pump-free Quran recitation recording.
// Disables browser autoGainControl (the main cause of rising/falling volume) and routes
// the microphone through a high-pass filter, controlled gain, gentle compressor, and peak limiter.

export interface StudioAudioSettings {
  gain: number; // 0.5 to 2.5 (default 1.25)
  stabilizer: boolean; // Gentle studio leveling compressor
  highpassFilter: boolean; // Removes low-frequency rumble/pops (< 75 Hz)
  echoCancellation: boolean; // Helpful if speakers are active nearby
}

export const DEFAULT_STUDIO_AUDIO_SETTINGS: StudioAudioSettings = {
  gain: 1.25,
  stabilizer: true,
  highpassFilter: true,
  echoCancellation: false,
};

export interface StudioAudioSession {
  rawStream: MediaStream;
  processedStream: MediaStream;
  context: AudioContext;
  analyser: AnalyserNode;
  setGain: (value: number) => void;
  setStabilizer: (enabled: boolean) => void;
  setHighpass: (enabled: boolean) => void;
  readLevel: () => number; // 0..100 RMS level
  dispose: () => void;
}

export async function requestStableMicStream(echoCancellation: boolean): Promise<MediaStream> {
  const preferredConstraints: MediaStreamConstraints = {
    audio: {
      autoGainControl: false,
      noiseSuppression: false,
      echoCancellation,
      channelCount: 1,
      sampleRate: 48000,
    },
  };

  try {
    return await navigator.mediaDevices.getUserMedia(preferredConstraints);
  } catch (err) {
    // Only fall back to bare audio constraints if the device rejects advanced constraints
    const name = err instanceof DOMException ? err.name : '';
    if (name === 'OverconstrainedError' || name === 'TypeError') {
      return await navigator.mediaDevices.getUserMedia({ audio: true });
    }
    throw err;
  }
}

export async function createStudioAudioSession(
  initial: StudioAudioSettings
): Promise<StudioAudioSession> {
  const rawStream = await requestStableMicStream(initial.echoCancellation);

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) {
    // Release stream before signaling caller to fall back to raw MediaRecorder
    rawStream.getTracks().forEach((track) => track.stop());
    throw new Error('AUDIO_CTX_UNAVAILABLE');
  }

  let context: AudioContext;
  try {
    context = new AudioCtx({ sampleRate: 48000 });
  } catch {
    try {
      context = new AudioCtx();
    } catch {
      rawStream.getTracks().forEach((track) => track.stop());
      throw new Error('AUDIO_CTX_UNAVAILABLE');
    }
  }
  if (context.state === 'suspended') {
    try {
      await context.resume();
    } catch {
      // ignore resume error; caller handles playback/record
    }
  }

  const source = context.createMediaStreamSource(rawStream);

  // 1. High-pass filter strips low-frequency wind pops & AC hum (< 75 Hz)
  const highpass = context.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = initial.highpassFilter ? 75 : 10;
  highpass.Q.value = 0.7;

  // 2. Manual stable gain node (replaces unstable browser AGC)
  const gainNode = context.createGain();
  gainNode.gain.value = Math.max(0.5, Math.min(2.5, initial.gain));

  // 3. Gentle vocal leveling compressor tuned for Quranic madds & pauses (no pumping)
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = initial.stabilizer ? -22 : 0;
  compressor.knee.value = initial.stabilizer ? 24 : 0;
  compressor.ratio.value = initial.stabilizer ? 3 : 1;
  compressor.attack.value = 0.02;
  compressor.release.value = 0.28;

  // 4. Peak safeguard limiter so loud syllables never clip
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -2;
  limiter.knee.value = 4;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.08;

  // 5. Real-time level analyser
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.6;
  const dataArray = new Uint8Array(analyser.fftSize);

  const destination = context.createMediaStreamDestination();

  source.connect(highpass);
  highpass.connect(gainNode);
  gainNode.connect(compressor);
  compressor.connect(limiter);
  limiter.connect(analyser);
  limiter.connect(destination);

  let disposed = false;

  return {
    rawStream,
    processedStream: destination.stream,
    context,
    analyser,
    setGain(value: number) {
      if (disposed) return;
      const clamped = Math.max(0.5, Math.min(2.5, value));
      gainNode.gain.setTargetAtTime(clamped, context.currentTime, 0.04);
    },
    setStabilizer(enabled: boolean) {
      if (disposed) return;
      compressor.threshold.setTargetAtTime(enabled ? -22 : 0, context.currentTime, 0.04);
      compressor.knee.setTargetAtTime(enabled ? 24 : 0, context.currentTime, 0.04);
      compressor.ratio.setTargetAtTime(enabled ? 3 : 1, context.currentTime, 0.04);
    },
    setHighpass(enabled: boolean) {
      if (disposed) return;
      highpass.frequency.setTargetAtTime(enabled ? 75 : 10, context.currentTime, 0.04);
    },
    readLevel() {
      if (disposed) return 0;
      analyser.getByteTimeDomainData(dataArray);
      let sumSq = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const centered = (dataArray[i] - 128) / 128;
        sumSq += centered * centered;
      }
      const rms = Math.sqrt(sumSq / dataArray.length);
      return Math.min(100, Math.round(rms * 240));
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      try {
        source.disconnect();
        highpass.disconnect();
        gainNode.disconnect();
        compressor.disconnect();
        limiter.disconnect();
        analyser.disconnect();
      } catch {
        // ignore
      }
      rawStream.getTracks().forEach((t) => t.stop());
      destination.stream.getTracks().forEach((t) => t.stop());
      if (context.state !== 'closed') {
        void context.close().catch(() => {});
      }
    },
  };
}
