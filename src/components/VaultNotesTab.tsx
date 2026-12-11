import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  FileText,
  Mic,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { VaultNote } from '../types';
import { VaultService } from '../services/vaultService';

interface VaultNotesTabProps {
  notes: VaultNote[];
  onNotify: (msg: string) => void;
}

const MAX_AUDIO_SECONDS = 120; // Limite seguro para manter payload < 1 MiB no Firestore
const AUDIO_BITRATE_BPS = 24_000;

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Falha ao ler gravação de áudio.'));
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'audio/webm' });
}

const EncryptedAudioPlayer: React.FC<{
  noteId: string;
  audioBase64: string;
  mimeType: string;
}> = ({ audioBase64, mimeType }) => {
  const objectUrl = useMemo(() => {
    try {
      const blob = base64ToBlob(audioBase64, mimeType);
      const url = URL.createObjectURL(blob);
      return VaultService.registerAudioObjectUrl(url);
    } catch {
      return '';
    }
  }, [audioBase64, mimeType]);

  useEffect(() => {
    return () => {
      if (objectUrl) {
        VaultService.revokeAudioObjectUrl(objectUrl);
      }
    };
  }, [objectUrl]);

  if (!objectUrl) {
    return (
      <span className="text-xs font-semibold text-[#dc2626]">
        Não foi possível decodificar o áudio desta nota.
      </span>
    );
  }

  return (
    <audio
      controls
      preload="metadata"
      src={objectUrl}
      className="w-full h-10 rounded-lg"
    />
  );
};

export const VaultNotesTab: React.FC<VaultNotesTabProps> = ({ notes, onNotify }) => {
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [savingText, setSavingText] = useState(false);

  // Gravação híbrida (MediaRecorder + Web Speech API pt-BR)
  const [recording, setRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [savingAudio, setSavingAudio] = useState(false);

  const [confirmDeleteNoteId, setConfirmDeleteNoteId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef<number>(0);
  const transcriptRef = useRef<string>('');

  const speechSupported = useMemo(() => getSpeechRecognitionCtor() !== null, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleSaveTextNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) {
      onNotify('Escreva algum conteúdo na anotação antes de salvar.');
      return;
    }
    setSavingText(true);
    try {
      const nowIso = new Date().toISOString();
      const note: VaultNote = {
        id: `vnote_${Date.now()}`,
        kind: 'text',
        title: noteTitle.trim() || 'Anotação Rápida',
        content: noteContent.trim(),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      await VaultService.saveNote(note);
      setNoteTitle('');
      setNoteContent('');
      onNotify('Anotação criptografada e salva no cofre!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar anotação.');
    } finally {
      setSavingText(false);
    }
  };

  const stopRecordingAndSave = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const startRecording = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onNotify('Microfone não suportado neste navegador.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      elapsedRef.current = 0;
      transcriptRef.current = '';
      setElapsedSeconds(0);
      setLiveTranscript('');

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, {
            mimeType: preferredMime,
            audioBitsPerSecond: AUDIO_BITRATE_BPS,
          })
        : new MediaRecorder(stream, { audioBitsPerSecond: AUDIO_BITRATE_BPS });

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;

        const mimeType = recorder.mimeType || preferredMime || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        audioChunksRef.current = [];

        if (blob.size === 0) return;

        // Trava de segurança de tamanho (< 650 KB binário ≈ < 900 KB base64 criptografado no Firestore)
        if (blob.size > 650_000) {
          onNotify(
            'Gravação excedeu o limite seguro de 1 MiB do Firestore. Tente áudios mais curtos.'
          );
          return;
        }

        setSavingAudio(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const nowIso = new Date().toISOString();
          const finalTranscript = transcriptRef.current.trim();
          const note: VaultNote = {
            id: `vaudio_${Date.now()}`,
            kind: 'audio',
            title:
              noteTitle.trim() ||
              `Nota de Voz (${new Date().toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })})`,
            content:
              finalTranscript ||
              'Gravação de voz criptografada (sem transcrição automática disponível).',
            audioBase64,
            audioMimeType: mimeType,
            durationSeconds: elapsedRef.current,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          await VaultService.saveNote(note);
          setNoteTitle('');
          setLiveTranscript('');
          onNotify('Nota de voz criptografada em AES-256 salva no cofre!');
        } catch (err) {
          onNotify(err instanceof Error ? err.message : 'Erro ao criptografar/salvar nota de voz.');
        } finally {
          setSavingAudio(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(1000);
      setRecording(true);

      // Web Speech API simultânea (pt-BR) quando suportada
      const SpeechCtor = getSpeechRecognitionCtor();
      if (SpeechCtor) {
        try {
          const recognition = new SpeechCtor();
          recognition.lang = 'pt-BR';
          recognition.continuous = true;
          recognition.interimResults = true;
          let finalizedText = '';

          recognition.onresult = (ev) => {
            let interim = '';
            for (let i = ev.resultIndex; i < ev.results.length; i++) {
              const res = ev.results[i];
              const chunk = res[0]?.transcript || '';
              if (res.isFinal) {
                finalizedText = `${finalizedText} ${chunk}`.trim();
              } else {
                interim = `${interim} ${chunk}`.trim();
              }
            }
            const combined = `${finalizedText} ${interim}`.trim();
            transcriptRef.current = combined;
            setLiveTranscript(combined);
          };
          recognition.onerror = () => {
            // Segue gravando áudio normalmente se transcrição falhar
          };
          recognition.start();
          recognitionRef.current = recognition;
        } catch {
          // ignore speech errors
        }
      }

      timerRef.current = setInterval(() => {
        elapsedRef.current += 1;
        setElapsedSeconds(elapsedRef.current);
        if (elapsedRef.current >= MAX_AUDIO_SECONDS) {
          onNotify('Limite máximo de 2 minutos atingido; salvando gravação...');
          stopRecordingAndSave();
        }
      }, 1000);
    } catch {
      onNotify('Permissão de microfone negada ou dispositivo indisponível.');
    }
  };

  const handleDeleteNote = async (note: VaultNote) => {
    if (confirmDeleteNoteId !== note.id) {
      setConfirmDeleteNoteId(note.id);
      return;
    }
    try {
      await VaultService.deleteNote(note.id);
      setConfirmDeleteNoteId(null);
      onNotify(`Nota "${note.title}" removida.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir nota.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Editor Rápido: Texto Livre + Botão Microfone Híbrido */}
      <form
        onSubmit={handleSaveTextNote}
        className="rounded-[16px] border border-[#dde5f0] bg-[#f8fafc] p-4 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="vnote-title" className="block text-xs font-bold text-[#334155] mb-1">
              Título (opcional)
            </label>
            <input
              id="vnote-title"
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Ex: Ideia de arquitetura ou lembrete"
              className="field-input text-sm"
            />
          </div>

          <div className="flex items-end gap-2">
            {!recording ? (
              <button
                type="button"
                disabled={savingAudio}
                onClick={() => void startRecording()}
                className="btn btn--amber tactile min-h-[46px] w-full"
              >
                <Mic className="w-4 h-4 shrink-0" />
                <span>
                  {savingAudio
                    ? 'Criptografando Áudio...'
                    : '🎙️ Gravar Nota de Voz (máx 2m)'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecordingAndSave}
                className="btn btn--danger-outline tactile min-h-[46px] w-full border-[#dc2626] bg-[#dc2626] text-white"
              >
                <Square className="w-4 h-4 shrink-0" />
                <span>
                  Parar e Salvar ({elapsedSeconds}s / {MAX_AUDIO_SECONDS}s)
                </span>
              </button>
            )}
          </div>
        </div>

        {recording && (
          <div className="rounded-[12px] border border-[#fca5a5] bg-[#fef2f2] p-3 text-xs space-y-1">
            <div className="font-bold text-[#991b1b] flex items-center justify-between gap-2">
              <span>Gravando áudio criptografado (Opus 24kbps)...</span>
              <span className="font-mono tabular-nums">{elapsedSeconds}s</span>
            </div>
            <div className="text-[#7f1d1d]">
              {speechSupported
                ? liveTranscript || 'Ouvindo transcrição automática em pt-BR...'
                : 'Transcrição automática indisponível neste navegador (áudio será salvo normalmente).'}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="vnote-content" className="block text-xs font-bold text-[#334155] mb-1">
            Texto Livre (Criptografado em AES-256)
          </label>
          <textarea
            id="vnote-content"
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Escreva anotações privadas, comandos, chaves de recuperação..."
            className="field-textarea text-sm min-h-[96px]"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingText || recording}
            className="btn btn--success tactile min-h-[44px]"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{savingText ? 'Salvando...' : 'Salvar Anotação de Texto'}</span>
          </button>
        </div>
      </form>

      {/* Lista de Notas Criptografadas */}
      {notes.length === 0 ? (
        <div className="rounded-[16px] border border-dashed border-[#c5d2e3] bg-[#eef2f8]/60 p-6 text-center text-xs sm:text-sm font-semibold text-[#64748b]">
          Nenhuma anotação ou nota de voz salva neste cofre ainda.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {notes.map((note) => (
            <article
              key={note.id}
              className="rounded-[16px] border-[1.5px] border-[#dde5f0] bg-white p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#1d4ed8]">
                      {note.kind === 'audio' ? (
                        <Volume2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{note.kind === 'audio' ? 'Nota de Voz' : 'Texto Criptografado'}</span>
                      {note.durationSeconds !== undefined && (
                        <span className="font-mono text-[#64748b] tabular-nums">
                          · {note.durationSeconds}s
                        </span>
                      )}
                    </div>
                    <h4 className="font-display text-sm sm:text-base font-bold text-[#0f172a] m-0 mt-0.5 break-words">
                      {note.title}
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDeleteNote(note)}
                    className={`min-h-[36px] px-2.5 rounded-[8px] border flex items-center gap-1 text-xs font-bold cursor-pointer shrink-0 ${
                      confirmDeleteNoteId === note.id
                        ? 'border-[#dc2626] bg-[#dc2626] text-white'
                        : 'border-[#fecaca] bg-[#fef2f2] text-[#dc2626]'
                    }`}
                    aria-label={`Excluir nota ${note.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {confirmDeleteNoteId === note.id && <span>Confirmar</span>}
                  </button>
                </div>

                {note.kind === 'audio' && note.audioBase64 && (
                  <EncryptedAudioPlayer
                    noteId={note.id}
                    audioBase64={note.audioBase64}
                    mimeType={note.audioMimeType || 'audio/webm'}
                  />
                )}

                <p className="m-0 text-xs sm:text-sm text-[#334155] whitespace-pre-wrap leading-relaxed break-words">
                  {note.content}
                </p>
              </div>

              <div className="pt-2 border-t border-[#eef2f8] font-mono text-[10.5px] text-[#64748b]">
                {new Date(note.createdAt).toLocaleString('pt-BR')}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
