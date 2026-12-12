import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mic,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
  Unlock,
  Volume2,
  X,
} from 'lucide-react';
import type { VaultNote } from '../types';
import { UtilitiesNotesService } from '../services/utilitiesService';

interface UtilitiesNotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const MAX_AUDIO_SECONDS = 120;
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

const EncryptedNoteAudioPlayer: React.FC<{
  audioBase64: string;
  mimeType: string;
}> = ({ audioBase64, mimeType }) => {
  const objectUrl = useMemo(() => {
    try {
      const blob = base64ToBlob(audioBase64, mimeType);
      const url = URL.createObjectURL(blob);
      return UtilitiesNotesService.registerAudioObjectUrl(url);
    } catch {
      return '';
    }
  }, [audioBase64, mimeType]);

  useEffect(() => {
    return () => {
      if (objectUrl) {
        UtilitiesNotesService.revokeAudioObjectUrl(objectUrl);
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

export const UtilitiesNotesModal: React.FC<UtilitiesNotesModalProps> = ({
  isOpen,
  onClose,
  onNotify,
}) => {
  const [statusLoading, setStatusLoading] = useState(true);
  const [vaultMode, setVaultMode] = useState<
    'unlocked' | 'locked' | 'not_initialized' | 'error'
  >('locked');
  const [statusError, setStatusError] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const [notes, setNotes] = useState<VaultNote[]>([]);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [savingText, setSavingText] = useState(false);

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

  const checkStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError('');
    try {
      const res = await UtilitiesNotesService.checkMetaStatus();
      if (res.status === 'error') {
        setVaultMode('error');
        setStatusError(res.error);
      } else {
        setVaultMode(res.status);
      }
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    void checkStatus();
  }, [isOpen, checkStatus]);

  useEffect(() => {
    if (!isOpen || vaultMode !== 'unlocked') return;
    const unsub = UtilitiesNotesService.subscribeNotes(
      (nextNotes) => setNotes(nextNotes),
      (errMsg) => onNotify(errMsg)
    );
    return () => {
      unsub();
    };
  }, [isOpen, vaultMode, onNotify]);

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

  if (!isOpen) return null;

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await UtilitiesNotesService.unlock(password);
      if (res.ok) {
        setVaultMode('unlocked');
        setPassword('');
        setShowPass(false);
        onNotify('Anotações & Notas de Voz desbloqueadas em AES-256!');
      } else if (res.notInitialized) {
        setVaultMode('not_initialized');
      } else {
        setAuthError(res.error || 'Erro ao desbloquear.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password.length < 4) {
      setAuthError('A senha deve ter pelo menos 4 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('A confirmação da senha não confere.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await UtilitiesNotesService.createAndUnlock(password);
      if (res.ok) {
        setVaultMode('unlocked');
        setPassword('');
        setConfirmPassword('');
        setShowPass(false);
        onNotify('Cofre de Anotações & Voz criado em utilitarios_notas (AES-256)!');
      } else {
        setAuthError(res.error || 'Erro ao criar proteção AES-256.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSaveTextNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) {
      onNotify('Escreva algum conteúdo antes de salvar.');
      return;
    }
    setSavingText(true);
    try {
      const nowIso = new Date().toISOString();
      await UtilitiesNotesService.saveNote({
        id: `unote_${Date.now()}`,
        kind: 'text',
        title: noteTitle.trim() || 'Anotação Rápida',
        content: noteContent.trim(),
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      setNoteTitle('');
      setNoteContent('');
      onNotify('Anotação salva criptografada em utilitarios_notas!');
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
        if (blob.size > 650_000) {
          onNotify('Gravação excedeu o limite seguro do Firestore. Tente áudios mais curtos.');
          return;
        }

        setSavingAudio(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const nowIso = new Date().toISOString();
          const finalTranscript = transcriptRef.current.trim();
          await UtilitiesNotesService.saveNote({
            id: `uaudio_${Date.now()}`,
            kind: 'audio',
            title:
              noteTitle.trim() ||
              `Nota de Voz (${new Date().toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })})`,
            content:
              finalTranscript ||
              'Gravação de voz criptografada em AES-256.',
            audioBase64,
            audioMimeType: mimeType,
            durationSeconds: elapsedRef.current,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          setNoteTitle('');
          setLiveTranscript('');
          onNotify('Nota de voz criptografada salva em utilitarios_notas!');
        } catch (err) {
          onNotify(err instanceof Error ? err.message : 'Erro ao salvar nota de voz.');
        } finally {
          setSavingAudio(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(1000);
      setRecording(true);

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
              if (res.isFinal) finalizedText = `${finalizedText} ${chunk}`.trim();
              else interim = `${interim} ${chunk}`.trim();
            }
            const combined = `${finalizedText} ${interim}`.trim();
            transcriptRef.current = combined;
            setLiveTranscript(combined);
          };
          recognition.onerror = () => undefined;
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
      await UtilitiesNotesService.deleteNote(note.id);
      setConfirmDeleteNoteId(null);
      onNotify(`Nota "${note.title}" removida.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir nota.');
    }
  };

  const handleLockNotes = () => {
    UtilitiesNotesService.lockAndPurgeRam();
    setNotes([]);
    setVaultMode('locked');
    onNotify('Anotações & Notas de Voz trancadas e RAM limpa.');
  };

  return (
    <div
      className="qg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="utilities-notes-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="qg-modal-card max-w-3xl max-h-[90dvh] flex flex-col">
        <div className="qg-modal-head shrink-0">
          <div className="min-w-0">
            <h2 id="utilities-notes-modal-title" className="qg-modal-title flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#2563eb] shrink-0" />
              <span>Anotações &amp; Notas de Voz (AES-256)</span>
            </h2>
            <p className="qg-modal-subtitle">
              Texto livre e áudio do microfone criptografados no Firestore (<code className="font-mono">utilitarios_notas</code>).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5 shrink-0"
            aria-label="Fechar Anotações e Notas de Voz"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="qg-modal-body overflow-y-auto flex-1">
          {statusLoading ? (
            <div className="flex items-center justify-center gap-3 py-8 text-sm font-semibold text-[#2563eb]">
              <RefreshCw className="w-5 h-5 animate-spin" />
              <span>Verificando <code className="font-mono">utilitarios_notas</code> no Firestore...</span>
            </div>
          ) : vaultMode === 'error' ? (
            <div className="space-y-3">
              <div className="rounded-[12px] border border-[#fca5a5] bg-[#fef2f2] p-3.5 text-xs sm:text-sm font-semibold text-[#991b1b] flex items-start gap-2.5" role="alert">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{statusError}</span>
              </div>
              <div className="flex justify-end">
                <button type="button" onClick={() => void checkStatus()} className="btn btn--primary tactile">
                  <RefreshCw className="w-4 h-4" />
                  <span>Tentar Novamente</span>
                </button>
              </div>
            </div>
          ) : vaultMode !== 'unlocked' ? (
            <div className="rounded-[16px] border border-[#dde5f0] bg-[#f8fafc] p-4 sm:p-5 space-y-4 max-w-lg mx-auto w-full">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#0f172a] m-0">
                    {vaultMode === 'not_initialized'
                      ? 'Definir Senha das Anotações & Voz (AES-256)'
                      : 'Desbloquear Anotações & Notas de Voz'}
                  </h3>
                  <p className="text-xs text-[#64748b] m-0 mt-0.5">
                    {vaultMode === 'not_initialized'
                      ? 'Primeiro acesso: defina uma senha para criptografar seus textos e gravações no Firestore.'
                      : 'Digite sua senha para descriptografar anotações e players de áudio em RAM.'}
                  </p>
                </div>
              </div>

              <form
                onSubmit={vaultMode === 'not_initialized' ? handleCreateSubmit : handleUnlockSubmit}
                className="space-y-3"
              >
                <div>
                  <label htmlFor="unotes-pass" className="block text-xs font-bold text-[#334155] mb-1">
                    Senha de Proteção AES-256
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="unotes-pass"
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={4}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="Digite sua senha..."
                      className="field-input text-sm flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="btn btn--secondary tactile min-h-[46px] min-w-[46px] px-2.5"
                      aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {vaultMode === 'not_initialized' && (
                  <div>
                    <label htmlFor="unotes-confirm" className="block text-xs font-bold text-[#334155] mb-1">
                      Confirmar Senha
                    </label>
                    <input
                      id="unotes-confirm"
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={4}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="Repita a senha..."
                      className="field-input text-sm"
                    />
                  </div>
                )}

                {authError && (
                  <div className="rounded-[10px] border border-[#fca5a5] bg-[#fef2f2] p-2.5 text-xs font-semibold text-[#991b1b]" role="alert">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="btn btn--primary tactile min-h-[46px] w-full"
                >
                  <Unlock className="w-4 h-4" />
                  <span>
                    {authSubmitting
                      ? 'Processando AES-256...'
                      : vaultMode === 'not_initialized'
                        ? 'Ativar e Abrir Anotações'
                        : 'Desbloquear Anotações'}
                  </span>
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Formulário de Nova Anotação ou Gravação de Voz */}
              <form
                onSubmit={handleSaveTextNote}
                className="rounded-[16px] border border-[#dde5f0] bg-[#f8fafc] p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="unote-title" className="block text-xs font-bold text-[#334155] mb-1">
                      Título (opcional)
                    </label>
                    <input
                      id="unote-title"
                      type="text"
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      placeholder="Ex: Lembrete rápido ou ideia"
                      className="field-input text-sm"
                    />
                  </div>

                  <div className="flex items-end">
                    {!recording ? (
                      <button
                        type="button"
                        disabled={savingAudio}
                        onClick={() => void startRecording()}
                        className="btn btn--amber tactile min-h-[46px] w-full"
                      >
                        <Mic className="w-4 h-4 shrink-0" />
                        <span>
                          {savingAudio ? 'Criptografando Áudio...' : '🎙️ Gravar Nota de Voz'}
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
                    <div className="font-bold text-[#991b1b] flex items-center justify-between">
                      <span>Gravando áudio pelo microfone (AES-256)...</span>
                      <span className="font-mono tabular-nums">{elapsedSeconds}s</span>
                    </div>
                    <div className="text-[#7f1d1d]">
                      {speechSupported
                        ? liveTranscript || 'Ouvindo transcrição em pt-BR...'
                        : 'Áudio sendo gravado para criptografia.'}
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="unote-content" className="block text-xs font-bold text-[#334155] mb-1">
                    Anotação em Texto Livre
                  </label>
                  <textarea
                    id="unote-content"
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Digite sua anotação privada..."
                    className="field-textarea text-sm min-h-[90px]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleLockNotes}
                    className="btn btn--danger-outline tactile min-h-[42px] text-xs"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Trancar Anotações</span>
                  </button>

                  <button
                    type="submit"
                    disabled={savingText || recording}
                    className="btn btn--success tactile min-h-[42px]"
                  >
                    <Check className="w-4 h-4" />
                    <span>{savingText ? 'Salvando...' : 'Salvar Anotação'}</span>
                  </button>
                </div>
              </form>

              {/* Lista de Anotações & Players de Áudio */}
              {notes.length === 0 ? (
                <div className="rounded-[14px] border border-dashed border-[#c5d2e3] bg-[#eef2f8]/60 p-6 text-center text-xs sm:text-sm font-semibold text-[#64748b]">
                  Nenhuma anotação ou nota de voz salva ainda.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {notes.map((note) => (
                    <article
                      key={note.id}
                      className="rounded-[16px] border-[1.5px] border-[#dde5f0] bg-white p-4 space-y-2.5 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-[#2563eb]">
                              {note.kind === 'audio' ? (
                                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <FileText className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{note.kind === 'audio' ? 'Nota de Voz' : 'Texto Livre'}</span>
                              {note.durationSeconds !== undefined && (
                                <span className="font-mono text-[#64748b] tabular-nums">
                                  · {note.durationSeconds}s
                                </span>
                              )}
                            </div>
                            <h4 className="font-display text-sm font-bold text-[#0f172a] m-0 mt-0.5 break-words">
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
                            aria-label={`Excluir ${note.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {confirmDeleteNoteId === note.id && <span>Confirmar</span>}
                          </button>
                        </div>

                        {note.kind === 'audio' && note.audioBase64 && (
                          <EncryptedNoteAudioPlayer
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
          )}
        </div>
      </div>
    </div>
  );
};
