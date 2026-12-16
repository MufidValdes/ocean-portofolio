/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Languages,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import {
  LIVE_TRANSLATE_LANGUAGES,
  LIVE_TRANSLATE_VOICES,
  TRANSLATIONS,
} from '../../config/i18n';
import { usePreferences } from '../../context/PreferencesContext';

interface LiveTranslatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TranscriptEntry {
  id: string;
  kind: 'input' | 'output';
  text: string;
}

function pcmFloatToBase64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64PcmToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const int16 = new Int16Array(bytes.buffer, 0, sampleCount);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export const LiveTranslatorModal: React.FC<LiveTranslatorModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { language } = usePreferences();
  const t = TRANSLATIONS[language].liveTranslate;

  const [targetLang, setTargetLang] = useState<string>(language === 'id' ? 'en' : 'id');
  const [voiceName, setVoiceName] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'connecting' | 'listening'>('idle');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);

  // Mutable refs for Web Audio callbacks & cleanup
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isActiveRef = useRef<boolean>(false);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts.length]);

  const stopActivePlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // ignore already-stopped nodes
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  const stopSession = useCallback(() => {
    isActiveRef.current = false;
    stopActivePlayback();

    try {
      processorRef.current?.disconnect();
    } catch {
      // ignore
    }
    processorRef.current = null;

    try {
      sourceRef.current?.disconnect();
    } catch {
      // ignore
    }
    sourceRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      if (
        wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING
      ) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }

    setStatus('idle');
  }, [stopActivePlayback]);

  // Ensure teardown when closing modal or unmounting
  useEffect(() => {
    if (!isOpen) {
      stopSession();
    }
    return () => {
      stopSession();
    };
  }, [isOpen, stopSession]);

  const scheduleAudioChunk = useCallback(
    (base64Audio: string) => {
      const ctx = outputCtxRef.current;
      if (!ctx || !isActiveRef.current) return;

      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const samples = base64PcmToFloat32(base64Audio);
      if (samples.length === 0) return;

      const buffer = ctx.createBuffer(1, samples.length, 24000);
      buffer.getChannelData(0).set(samples);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);

      const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
      source.start(startTime);
      nextStartTimeRef.current = startTime + buffer.duration;

      activeSourcesRef.current.add(source);
      source.onended = () => {
        activeSourcesRef.current.delete(source);
      };
    },
    []
  );

  const appendTranscript = useCallback((kind: 'input' | 'output', chunkText: string) => {
    const clean = chunkText;
    if (!clean) return;
    setTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.kind === kind) {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: `${last.text}${last.text.endsWith(' ') || clean.startsWith(' ') ? '' : ' '}${clean}`.trim(),
        };
        return updated;
      }
      return [
        ...prev,
        {
          id: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind,
          text: clean.trim(),
        },
      ];
    });
  }, []);

  const startSession = async () => {
    if (status !== 'idle') return;
    setErrorText(null);
    setStatus('connecting');
    isActiveRef.current = true;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      if (!isActiveRef.current) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }

      streamRef.current = stream;

      // Input capture strictly at 16kHz PCM, output playback strictly at 24kHz PCM
      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProto}//${window.location.host}/api/live-translate?target=${encodeURIComponent(
        targetLang
      )}&voice=${encodeURIComponent(voiceName)}`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!isActiveRef.current) return;
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        sourceRef.current = source;
        processorRef.current = processor;

        source.connect(processor);
        processor.connect(inputCtx.destination);

        processor.onaudioprocess = (event) => {
          if (!isActiveRef.current) return;
          const socket = wsRef.current;
          if (!socket || socket.readyState !== WebSocket.OPEN) return;
          const floatSamples = event.inputBuffer.getChannelData(0);
          const base64 = pcmFloatToBase64(floatSamples);
          socket.send(JSON.stringify({ audio: base64 }));
        };

        setStatus('listening');
      };

      ws.onmessage = (event) => {
        if (!isActiveRef.current) return;
        try {
          const msg = JSON.parse(event.data) as {
            ready?: boolean;
            inputTranscript?: string;
            outputTranscript?: string;
            audio?: string;
            interrupted?: boolean;
            error?: string;
          };

          if (msg.error) {
            setErrorText(msg.error);
          }
          if (msg.interrupted) {
            stopActivePlayback();
          }
          if (msg.inputTranscript) {
            appendTranscript('input', msg.inputTranscript);
          }
          if (msg.outputTranscript) {
            appendTranscript('output', msg.outputTranscript);
          }
          if (msg.audio) {
            scheduleAudioChunk(msg.audio);
          }
        } catch {
          // ignore unparseable server message
        }
      };

      ws.onerror = () => {
        if (!isActiveRef.current) return;
        setErrorText(
          language === 'id'
            ? 'Koneksi audio real-time terputus atau diblokir.'
            : 'Real-time voice connection failed.'
        );
        stopSession();
      };

      ws.onclose = () => {
        if (isActiveRef.current) {
          stopSession();
        }
      };
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : language === 'id'
          ? 'Izin mikrofon ditolak atau perangkat audio tidak tersedia.'
          : 'Microphone access was denied or unavailable.';
      setErrorText(message);
      stopSession();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
    >
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Languages className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {t.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {t.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopSession();
              onClose();
            }}
            aria-label="Close translator"
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Settings Strip */}
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white dark:bg-slate-900">
          <div>
            <label
              htmlFor="live-target-lang"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {t.targetLangLabel}
            </label>
            <select
              id="live-target-lang"
              value={targetLang}
              disabled={status !== 'idle'}
              onChange={(e) => setTargetLang(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 disabled:opacity-60"
            >
              {LIVE_TRANSLATE_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="live-voice-style"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {t.voiceLabel}
            </label>
            <select
              id="live-voice-style"
              value={voiceName}
              disabled={status !== 'idle'}
              onChange={(e) => setVoiceName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 disabled:opacity-60"
            >
              {LIVE_TRANSLATE_VOICES.map((v) => (
                <option key={v.id || 'mirror'} value={v.id}>
                  {language === 'id' ? v.labelId : v.labelEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Transcript Feed */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3 bg-slate-50/70 dark:bg-slate-950/60 min-h-[220px]">
          {errorText && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-200">
              {errorText}
            </div>
          )}

          {transcripts.length === 0 ? (
            <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center px-4 space-y-2">
              <AudioLines className="w-7 h-7 text-slate-400 dark:text-slate-600" />
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md">
                {status === 'listening' ? t.listening : t.emptyTranscript}
              </p>
              <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                {t.micHint}
              </p>
            </div>
          ) : (
            transcripts.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 rounded-2xl border text-xs sm:text-sm leading-relaxed ${
                  item.kind === 'input'
                    ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                    : 'bg-teal-500/10 dark:bg-teal-950/50 border-teal-500/30 text-slate-900 dark:text-teal-100'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  {item.kind === 'output' && (
                    <Volume2 className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                  )}
                  <span>
                    {item.kind === 'input'
                      ? t.inputTranscriptTitle
                      : t.outputTranscriptTitle}
                  </span>
                </div>
                <p>{item.text}</p>
              </div>
            ))
          )}
          <div ref={transcriptEndRef} />
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            {status === 'connecting' && (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-500" />
                <span>{t.connecting}</span>
              </>
            )}
            {status === 'listening' && (
              <>
                <AudioLines className="w-3.5 h-3.5 text-teal-500" />
                <span className="text-teal-700 dark:text-teal-300 font-medium">
                  {t.listening}
                </span>
              </>
            )}
            {status === 'idle' && <span>{t.idle}</span>}
          </div>

          <div className="flex items-center gap-2">
            {transcripts.length > 0 && (
              <button
                type="button"
                onClick={() => setTranscripts([])}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}

            {status === 'idle' ? (
              <button
                type="button"
                onClick={startSession}
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold shadow-md transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Mic className="w-4 h-4" />
                <span>{t.startBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopSession}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-md transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <MicOff className="w-4 h-4" />
                <span>{t.stopBtn}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
