import { useEffect, useRef, useState } from 'react';
import { act } from './connection.js';
import { useTopic } from './hooks.js';

const canRecord = Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
const LONGEST_MS = 3 * 60_000;

const toBase64 = (blob) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1));
    reader.readAsDataURL(blob);
  });

// The deck records with its own mic and the laptop turns it into text (the tablet's speech service takes up to
// 20 s to start listening). What is heard is added after the text already typed.
// state: idle, recording, or working (the laptop is writing it out).
export function useDictation(onText, onError) {
  const info = useTopic('dictation');
  const [state, setState] = useState('idle');
  const session = useRef(null);

  const start = async (before = '') => {
    if (session.current) return;
    const current = { before: before.trim(), chunks: [] };
    session.current = current;
    setState('recording');
    act('dictation', 'warm');
    try {
      current.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      session.current = null;
      setState('idle');
      return onError?.('The mic is blocked: allow it for CodeDeck in the tablet settings');
    }
    current.recorder = new MediaRecorder(current.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 24_000 });
    current.recorder.ondataavailable = (e) => e.data.size && current.chunks.push(e.data);
    current.recorder.start();
    current.limit = setTimeout(() => stop(), LONGEST_MS);
  };

  // Resolves with the box's text once what was said is in it
  const stop = () => {
    const current = session.current;
    if (!current?.recorder) return Promise.resolve(null);
    session.current = null;
    clearTimeout(current.limit);
    setState('working');
    return new Promise((resolve) => {
      current.recorder.onstop = async () => {
        current.stream.getTracks().forEach((t) => t.stop());
        const res = await act('dictation', 'transcribe', { audio: await toBase64(new Blob(current.chunks, { type: 'audio/webm' })) });
        setState('idle');
        if (!res.ok) {
          onError?.(res.error);
          return resolve(null);
        }
        const text = [current.before, res.data?.text].filter(Boolean).join(' ');
        onText(text);
        resolve(text);
      };
      current.recorder.stop();
    });
  };

  useEffect(
    () => () => {
      session.current?.recorder?.stop();
      session.current?.stream?.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  return {
    can: canRecord && info?.installed === true,
    state,
    start,
    stop,
    toggle: (before) => (state === 'recording' ? stop() : state === 'idle' && start(before)),
  };
}
