import { useEffect, useRef, useState } from 'react';
import { voiceLimitSeconds, voiceSampleRate, waveHeaderSize } from '../shared/audio.js';
import { encodeWave } from './wave.js';

function releaseCapture(task) {
  clearTimeout(task.timer);
  if (task.recorder) {
    task.recorder.ondataavailable = null;
    task.recorder.onstop = null;
    task.recorder.onerror = null;
    if (task.recorder.state !== 'inactive') task.recorder.stop();
  }
  task.stream?.getTracks().forEach(track => track.stop());
  if (task.context && task.context.state !== 'closed') task.context.close().catch(() => {});
  task.context = null;
}

function releasePlayback(task) {
  task.controller.abort();
  if (task.source) {
    task.source.onended = null;
    task.source.stop();
  }
  if (task.context?.state !== 'closed') task.context?.close().catch(() => {});
}

async function openMicrophone() {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (failure) {
    if (!['NotReadableError', 'AbortError', 'NotFoundError'].includes(failure.name)) throw failure;
    const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
    const inputs = devices.filter(device => device.kind === 'audioinput' && device.deviceId &&
      !['default', 'communications'].includes(device.deviceId));
    const alternative = inputs.find(device => /array|built.in|internal/i.test(device.label)) ?? inputs[0];
    if (!alternative) throw failure;
    return navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: alternative.deviceId } } });
  }
}

export function useVoice(onTranscript) {
  const captureTask = useRef(null);
  const playbackTask = useRef(null);
  const [capture, setCapture] = useState(null);
  const [playback, setPlayback] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => () => {
    if (captureTask.current) {
      captureTask.current.controller.abort();
      releaseCapture(captureTask.current);
      captureTask.current = null;
    }
    if (playbackTask.current) {
      releasePlayback(playbackTask.current);
      playbackTask.current = null;
    }
  }, []);

  function cancelCapture() {
    const task = captureTask.current;
    if (!task) return;
    captureTask.current = null;
    task.controller.abort();
    releaseCapture(task);
    setCapture(null);
  }

  function stopPlayback() {
    const task = playbackTask.current;
    if (!task) return;
    playbackTask.current = null;
    releasePlayback(task);
    setPlayback(null);
  }

  function clear() {
    cancelCapture();
    stopPlayback();
    setNotice(null);
  }

  async function transcribeAudio(task, file, uploaded = false) {
    if (captureTask.current !== task) return;
    releaseCapture(task);
    setCapture('transcribing');
    try {
      if (!file.size || file.size > 8 * 1024 * 1024) throw new Error('invalidAudioFile');
      task.context = new AudioContext();
      const audio = await task.context.decodeAudioData(await file.arrayBuffer());
      if (captureTask.current !== task) return;
      if (uploaded && audio.duration > voiceLimitSeconds) throw new Error('invalidAudioFile');
      const samples = audio.getChannelData(0).subarray(0, audio.sampleRate * voiceLimitSeconds);
      const wave = encodeWave(samples, audio.sampleRate);
      if (wave.byteLength < waveHeaderSize + voiceSampleRate / 2) throw new Error('speechFailed');
      const response = await fetch(`/api/transcribe?language=${task.language}`, {
        method: 'POST',
        headers: { 'Content-Type': 'audio/wav' },
        body: wave,
        signal: task.controller.signal,
      });
      const result = await response.json();
      if (!response.ok || !result.text) {
        throw new Error(result.error === 'speechUnavailable' ? 'speechUnavailable' : 'speechFailed');
      }
      if (captureTask.current === task) {
        onTranscript(result.text);
        setNotice('review');
      }
    } catch (error) {
      if (captureTask.current === task) {
        const issue = ['speechUnavailable', 'invalidAudioFile'].includes(error.message) ? error.message
          : (uploaded && error.name === 'EncodingError' ? 'invalidAudioFile' : 'speechFailed');
        setNotice(issue);
      }
    } finally {
      if (captureTask.current === task) {
        releaseCapture(task);
        captureTask.current = null;
        setCapture(null);
      }
    }
  }

  function stopCapture(task = captureTask.current) {
    if (task?.recorder?.state !== 'recording') return;
    setCapture('transcribing');
    clearTimeout(task.timer);
    task.recorder.stop();
  }

  function useAudioFile(file, language) {
    if (!file || captureTask.current || !window.AudioContext) return;
    stopPlayback();
    const task = { controller: new AbortController(), language };
    captureTask.current = task;
    setNotice(null);
    void transcribeAudio(task, file, true);
  }

  async function record(language) {
    if (captureTask.current) {
      stopCapture();
      return;
    }
    stopPlayback();
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !window.AudioContext) {
      setNotice('micUnsupported');
      return;
    }

    const task = { controller: new AbortController(), language };
    captureTask.current = task;
    setNotice(null);
    setCapture('starting');
    try {
      const stream = await openMicrophone();
      if (captureTask.current !== task) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      task.stream = stream;
      const chunks = [];
      const recorder = new MediaRecorder(stream);
      task.recorder = recorder;
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      recorder.onstop = () => void transcribeAudio(task, new Blob(chunks, { type: recorder.mimeType }));
      recorder.onerror = () => {
        if (captureTask.current !== task) return;
        cancelCapture();
        setNotice('micFailed');
      };
      recorder.start();
      task.timer = setTimeout(() => stopCapture(task), voiceLimitSeconds * 1000);
      setCapture('recording');
    } catch (error) {
      if (captureTask.current !== task) return;
      cancelCapture();
      const deviceErrors = {
        NotAllowedError: 'micDenied',
        SecurityError: 'micDenied',
        NotFoundError: 'micMissing',
        NotReadableError: 'micInUse',
        AbortError: 'micInUse',
      };
      setNotice(deviceErrors[error.name] ?? 'micFailed');
      console.warn('JanSathi microphone:', error.name);
    }
  }

  async function play(id, text, language, loadSaved) {
    if (captureTask.current) return;
    const previous = playbackTask.current;
    stopPlayback();
    if (previous?.id === id) return;
    const task = { controller: new AbortController(), id };
    playbackTask.current = task;
    setNotice(null);
    setPlayback({ id, phase: 'loading' });
    try {
      task.context = new AudioContext();
      await task.context.resume();
      if (playbackTask.current !== task) return;
      let response = loadSaved ? await loadSaved() : null;
      if (!response) {
        response = await fetch('/api/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ language, text }),
          signal: task.controller.signal,
        });
        if (!response.ok) throw new Error('Audio unavailable');
      }
      const buffer = await task.context.decodeAudioData(await response.arrayBuffer());
      if (playbackTask.current !== task) return;
      task.source = task.context.createBufferSource();
      task.source.buffer = buffer;
      task.source.connect(task.context.destination);
      task.source.onended = stopPlayback;
      task.source.start();
      setPlayback({ id, phase: 'playing' });
    } catch {
      if (playbackTask.current !== task) return;
      stopPlayback();
      setNotice('audioFailed');
    }
  }

  return { capture, playback, notice, setNotice, record, useAudioFile, play, clear, stopPlayback };
}
