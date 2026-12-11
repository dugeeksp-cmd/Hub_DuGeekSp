import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type {
  FirestoreHeartbeatResult,
  FirestoreSyncStatusPayload,
} from '../services/firebaseBridge';

interface FirestoreStatusBannerProps {
  syncStatus: FirestoreSyncStatusPayload;
  onCheckConnection: () => Promise<FirestoreHeartbeatResult>;
}

type ConnectionState = 'checking' | 'online' | 'offline';

function formatFriendlyFirestoreDiagnostic(
  code?: string,
  message?: string
): string {
  const normalizedCode = (code || '').toLowerCase();
  const normalizedMsg = (message || '').toLowerCase();

  const safeCode = code || 'unknown';

  if (
    normalizedCode.includes('permission-denied') ||
    normalizedMsg.includes('permission-denied') ||
    normalizedMsg.includes('missing or insufficient permissions')
  ) {
    return `Erro de Permissão [${safeCode === 'unknown' ? 'permission-denied' : safeCode}]: As regras de segurança do Cloud Firestore no console 'hub-dugeeksp' estão bloqueando leitura/gravação. Libere as regras na aba Firestore > Regras.`;
  }

  if (
    normalizedCode.includes('unavailable') ||
    normalizedCode.includes('failed-precondition') ||
    normalizedMsg.includes('the client is offline') ||
    normalizedMsg.includes('failed-precondition')
  ) {
    return `Banco Indisponível [${safeCode === 'unknown' ? 'unavailable' : safeCode}]: Verifique sua internet ou se o banco Cloud Firestore já foi ativado no console do projeto 'hub-dugeeksp'.`;
  }

  if (
    normalizedCode.includes('invalid-api-key') ||
    normalizedCode.includes('app-not-authorized') ||
    normalizedMsg.includes('api-key-not-valid') ||
    normalizedMsg.includes('invalid-api-key')
  ) {
    return `Chave de API Inválida [${safeCode}]: Confira as credenciais em firebase-config.js.`;
  }
  const safeMessage =
    message || 'Não foi possível completar o teste de leitura/gravação no Cloud Firestore.';
  return `Erro técnico [${safeCode}]: ${safeMessage}`;
}

export const FirestoreStatusBanner: React.FC<FirestoreStatusBannerProps> = ({
  syncStatus,
  onCheckConnection,
}) => {
  const [testingNow, setTestingNow] = useState(false);
  const [lastResult, setLastResult] = useState<FirestoreHeartbeatResult | null>(null);
  const checkConnectionRef = useRef(onCheckConnection);
  checkConnectionRef.current = onCheckConnection;

  const runDiagnostic = useCallback(async () => {
    setTestingNow(true);
    try {
      const result = await checkConnectionRef.current();
      setLastResult(result);
    } finally {
      setTestingNow(false);
    }
  }, []);

  useEffect(() => {
    void runDiagnostic();
  }, [runDiagnostic]);

  const hasWriteFailure = Boolean(lastResult && !lastResult.ok);

  const effectiveState: ConnectionState = testingNow
    ? 'checking'
    : syncStatus.state === 'offline' || hasWriteFailure
      ? 'offline'
      : syncStatus.state === 'online'
        ? 'online'
        : 'checking';

  const statusClass =
    effectiveState === 'online'
      ? 'is-online'
      : effectiveState === 'offline'
        ? 'is-offline'
        : 'is-checking';

  const titleText =
    effectiveState === 'online'
      ? 'Firestore Conectado (Nuvem Ativa)'
      : effectiveState === 'offline'
        ? 'Falha na Conexão com o Firestore (Operando em Cache Local)'
        : syncStatus.hasPendingWrites
          ? 'Sincronizando gravações pendentes com o Firestore...'
          : 'Testando conexão com o Firestore...';

  const detailText =
    effectiveState === 'online'
      ? `${syncStatus.detail}${lastResult?.checkedAt ? ` • Último teste: ${lastResult.checkedAt}` : ''}`
      : effectiveState === 'offline'
        ? formatFriendlyFirestoreDiagnostic(
            lastResult && !lastResult.ok ? lastResult.code : syncStatus.code,
            lastResult && !lastResult.ok
              ? lastResult.message
              : syncStatus.message || syncStatus.detail
          )
        : syncStatus.detail || 'Validando gravação e leitura em tempo real no projeto hub-dugeeksp...';

  return (
    <section
      className={`chat-db-status ${statusClass}`}
      role="status"
      aria-live="polite"
      aria-label="Diagnóstico de conexão com o Cloud Firestore"
    >
      <div className="flex items-center gap-3 flex-1 min-w-[210px]">
        <span className="chat-db-status__dot" aria-hidden="true" />
        <div className="chat-db-status__texts">
          <strong>{titleText}</strong>
          <span className="chat-db-status__detail">{detailText}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void runDiagnostic()}
        disabled={testingNow}
        className="btn btn--secondary tactile min-h-[44px] px-3.5 text-xs sm:text-sm shrink-0"
        aria-label="Testar conexão com o Cloud Firestore agora"
      >
        <RefreshCw
          className={`w-4 h-4 shrink-0 ${testingNow ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{testingNow ? 'Testando...' : 'Testar Agora'}</span>
      </button>
    </section>
  );
};
