import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  FileText,
  Lightbulb,
  Mic,
  RefreshCw,
  Square,
  Unlock,
  X,
} from 'lucide-react';
import { UtilitiesNotesService } from '../services/utilitiesService';

interface QuickNoteFloatingButtonProps {
  onNotify: (msg: string) => void;
  onOpenFullNotes: () => void;
}

const MAX_QUICK_AUDIO_SECONDS = 90;
const AUDIO_BITRATE_BPS = 24_000;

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

export const QuickNoteFloatingButton: React.FC<QuickNoteFloatingButtonProps> = ({
  onNotify,
  onOpenFullNotes,
}) => {
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [vaultMode, setVaultMode] = useState<
    'unlocked' | 'locked' | 'not_initialized' | 'error'
  >('locked');
  const [statusError, setStatusError] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [savingText, setSavingText] = useState(false);

  const [recording, setRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [savingAudio, setSavingAudio] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef<number>(0);
  const titleRef = useRef<string>('');

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  const checkNotesVaultStatus = useCallback(async () => {
    setChecking(true);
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
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void checkNotesVaultStatus();
  }, [open, checkNotesVaultStatus]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleUnlockOrCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (vaultMode === 'not_initialized') {
      if (password.length < 4) {
        setAuthError('A senha deve ter pelo menos 4 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('A confirmação da senha não confere.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const res =
        vaultMode === 'not_initialized'
          ? await UtilitiesNotesService.createAndUnlock(password)
          : await UtilitiesNotesService.unlock(password);

      if (res.ok) {
        setVaultMode('unlocked');
        setPassword('');
        setConfirmPassword('');
        setShowPass(false);
        onNotify('Notas rápidas desbloqueadas em AES-256!');
      } else if ('notInitialized' in res && res.notInitialized) {
        setVaultMode('not_initialized');
      } else {
        setAuthError(res.error || 'Não foi possível desbloquear.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSaveQuickNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      onNotify('Digite uma anotação rápida antes de salvar.');
      return;
    }

    setSavingText(true);
    try {
      const nowIso = new Date().toISOString();
      await UtilitiesNotesService.saveNote({
        id: `unote_${Date.now()}`,
        kind: 'text',
        title: title.trim() || 'Nota Rápida',
        content: content.trim(),
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      setTitle('');
      setContent('');
      setOpen(false);
      onNotify('Nota rápida salva em utilitarios_notas!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar nota rápida.');
    } finally {
      setSavingText(false);
    }
  };

  const stopQuickRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const startQuickRecording = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onNotify('Microfone não suportado neste navegador.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      elapsedRef.current = 0;
      setElapsedSeconds(0);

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
          onNotify('Gravação excedeu o limite seguro do Firestore. Tente um áudio mais curto.');
          return;
        }

        setSavingAudio(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const nowIso = new Date().toISOString();
          await UtilitiesNotesService.saveNote({
            id: `uaudio_${Date.now()}`,
            kind: 'audio',
            title:
              titleRef.current.trim() ||
              `Áudio Rápido (${new Date().toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })})`,
            content: 'Nota de voz rápida gravada e criptografada em AES-256.',
            audioBase64,
            audioMimeType: mimeType,
            durationSeconds: elapsedRef.current,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          setTitle('');
          setOpen(false);
          onNotify('Áudio rápido salvo em utilitarios_notas!');
        } catch (err) {
          onNotify(err instanceof Error ? err.message : 'Erro ao salvar áudio rápido.');
        } finally {
          setSavingAudio(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(1000);
      setRecording(true);

      timerRef.current = setInterval(() => {
        elapsedRef.current += 1;
        setElapsedSeconds(elapsedRef.current);
        if (elapsedRef.current >= MAX_QUICK_AUDIO_SECONDS) {
          stopQuickRecording();
        }
      }, 1000);
    } catch {
      onNotify('Permissão de microfone negada ou dispositivo indisponível.');
    }
  };

  return (
    <>
      {open && (
        <section
          className="fixed bottom-20 right-4 sm:right-5 z-[75] w-[calc(100vw-2rem)] sm:w-96 rounded-[18px] border-[1.5px] border-[#2563eb] bg-white shadow-[0_18px_48px_rgba(15,23,42,0.22)] overflow-hidden"
          role="dialog"
          aria-label="Captura Rápida de Nota ou Áudio"
        >
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#dde5f0] bg-[#f8fafc]">
            <div className="flex items-center gap-2 min-w-0">
              <Lightbulb className="w-4 h-4 text-[#f59e0b] shrink-0" aria-hidden="true" />
              <h3 className="font-display text-sm font-bold text-[#0f172a] m-0 truncate">
                + Nota Rápida (AES-256)
              </h3>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenFullNotes();
                }}
                className="min-h-[32px] px-2.5 rounded-[8px] border border-[#dde5f0] bg-white hover:border-[#2563eb] text-[11px] font-bold text-[#2563eb] cursor-pointer"
              >
                Ver Todas
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[32px] min-w-[32px] rounded-[8px] border border-[#dde5f0] bg-white text-[#475569] flex items-center justify-center cursor-pointer"
                aria-label="Fechar Nota Rápida"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-4 space-y-3 max-h-[70dvh] overflow-y-auto overscroll-contain">
            {checking ? (
              <div className="flex items-center justify-center gap-2 py-5 text-xs font-semibold text-[#2563eb]">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Conectando às Notas no Firestore...</span>
              </div>
            ) : vaultMode === 'error' ? (
              <div className="space-y-2.5">
                <div className="rounded-[10px] border border-[#fca5a5] bg-[#fef2f2] p-2.5 text-xs font-semibold text-[#991b1b]">
                  {statusError}
                </div>
                <button
                  type="button"
                  onClick={() => void checkNotesVaultStatus()}
                  className="btn btn--primary tactile w-full min-h-[40px] text-xs"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Tentar Novamente</span>
                </button>
              </div>
            ) : vaultMode !== 'unlocked' ? (
              <form onSubmit={handleUnlockOrCreate} className="space-y-2.5">
                <p className="text-xs text-[#64748b] m-0 leading-snug">
                  {vaultMode === 'not_initialized'
                    ? 'Defina a senha AES-256 para começar a salvar notas e áudios no Firestore:'
                    : 'Digite sua senha AES-256 para destravar e salvar em utilitarios_notas:'}
                </p>

                <div className="flex items-center gap-1.5">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={4}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setAuthError('');
                    }}
                    placeholder="Senha das notas..."
                    className="field-input text-xs flex-1 min-h-[42px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="btn btn--secondary tactile min-h-[42px] min-w-[42px] px-2"
                    aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {vaultMode === 'not_initialized' && (
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={4}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setAuthError('');
                    }}
                    placeholder="Confirme a senha..."
                    className="field-input text-xs min-h-[42px]"
                  />
                )}

                {authError && (
                  <div className="rounded-[8px] border border-[#fca5a5] bg-[#fef2f2] p-2 text-[11px] font-semibold text-[#991b1b]">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="btn btn--primary tactile w-full min-h-[42px] text-xs"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>
                    {authSubmitting
                      ? 'Validando...'
                      : vaultMode === 'not_initialized'
                        ? 'Ativar e Escrever Nota'
                        : 'Destravar Notas'}
                  </span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleSaveQuickNote} className="space-y-2.5">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Título curto (opcional)"
                  className="field-input text-xs min-h-[40px]"
                  aria-label="Título da nota rápida"
                />

                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Anote uma ideia, comando ou lembrete..."
                  className="field-textarea text-xs sm:text-sm min-h-[96px]"
                  aria-label="Conteúdo da nota rápida"
                />

                {recording && (
                  <div className="rounded-[10px] border border-[#fca5a5] bg-[#fef2f2] px-3 py-2 text-xs font-bold text-[#991b1b] flex items-center justify-between">
                    <span>Gravando áudio...</span>
                    <span className="font-mono tabular-nums">
                      {elapsedSeconds}s / {MAX_QUICK_AUDIO_SECONDS}s
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  {!recording ? (
                    <button
                      type="button"
                      disabled={savingAudio}
                      onClick={() => void startQuickRecording()}
                      className="btn btn--amber tactile min-h-[42px] px-3 text-xs shrink-0"
                      title="Gravar áudio curto direto para utilitarios_notas"
                    >
                      <Mic className="w-3.5 h-3.5 shrink-0" />
                      <span>{savingAudio ? 'Salvando...' : 'Gravar Áudio'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopQuickRecording}
                      className="btn btn--danger-outline tactile min-h-[42px] px-3 text-xs bg-[#dc2626] text-white border-[#dc2626] shrink-0"
                    >
                      <Square className="w-3.5 h-3.5 shrink-0" />
                      <span>Parar ({elapsedSeconds}s)</span>
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={savingText || recording}
                    className="btn btn--success tactile min-h-[42px] text-xs flex-1"
                  >
                    {savingText ? (
                      <span>Salvando...</span>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>Salvar Nota</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      )}

      {/* Botão Flutuante Fixo no Canto Inferior Direito */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Abrir captura rápida de nota ou áudio"
        className="tactile fixed bottom-5 right-4 sm:right-5 z-[70] min-h-[48px] px-4 py-2.5 rounded-full border border-[#1d4ed8] bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-display text-xs sm:text-sm font-bold shadow-[0_10px_28px_rgba(37,99,235,0.38)] flex items-center gap-2 cursor-pointer"
      >
        {open ? (
          <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Lightbulb className="w-4 h-4 text-[#fde047] shrink-0" aria-hidden="true" />
        )}
        <span>+ Nota Rápida</span>
      </button>
    </>
  );
};
