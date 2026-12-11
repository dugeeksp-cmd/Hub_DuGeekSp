import React from 'react';
import { RefreshCw } from 'lucide-react';
import type {
  FirestoreHeartbeatResult,
  FirestoreSyncStatusPayload,
} from '../services/firebaseBridge';

interface FirestoreStatusBannerProps {
  syncStatus: FirestoreSyncStatusPayload;
  heartbeatResult: FirestoreHeartbeatResult | null;
  checkingNow: boolean;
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
  heartbeatResult,
  checkingNow,
  onCheckConnection,
}) => {
  const hasWriteFailure = Boolean(heartbeatResult && !heartbeatResult.ok);
  const hasSyncFailure = syncStatus.state === 'offline';
  const hasAnyError = hasWriteFailure || hasSyncFailure;

  // Oculta completamente quando conectado ou em verificação inicial sem falhas
  if (!hasAnyError) {
    return null;
  }

  const effectiveState: ConnectionState = checkingNow ? 'checking' : 'offline';
  const statusClass = effectiveState === 'checking' ? 'is-checking' : 'is-offline';

  const titleText =
    effectiveState === 'checking'
      ? 'Testando reconexão com o Cloud Firestore...'
      : 'Falha na Conexão com o Firestore (Operando em Cache Local)';

  const detailText =
    effectiveState === 'checking'
      ? 'Validando gravação e leitura em tempo real no projeto hub-dugeeksp...'
      : formatFriendlyFirestoreDiagnostic(
          heartbeatResult && !heartbeatResult.ok ? heartbeatResult.code : syncStatus.code,
          heartbeatResult && !heartbeatResult.ok
            ? heartbeatResult.message
            : syncStatus.message || syncStatus.detail
        );

  return (
    <section
      className={`chat-db-status ${statusClass}`}
      role="alert"
      aria-live="polite"
      aria-label="Alerta de falha de conexão com o Cloud Firestore"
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
        onClick={() => void onCheckConnection()}
        disabled={checkingNow}
        className="btn btn--secondary tactile min-h-[44px] px-3.5 text-xs sm:text-sm shrink-0"
        aria-label="Testar conexão com o Cloud Firestore agora"
      >
        <RefreshCw
          className={`w-4 h-4 shrink-0 ${checkingNow ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{checkingNow ? 'Testando...' : 'Testar Agora'}</span>
      </button>
    </section>
  );
};
