import type { HubAuthSession } from '../types';
import { loadFirebaseBridge } from './firebaseBridge';

const AUTH_STORAGE_KEY = 'dugeeksp_hub_auth_session';

const OFFLINE_PREVIEW_SESSION: HubAuthSession = {
  authenticated: true,
  roleLabel: 'Admin Master',
  email: 'dugeeksp@gmail.com',
  displayName: 'Eduardo Lima',
  mode: 'google-preview',
};

/**
 * Camada isolada de autenticação Google / Firebase (`hub-dugeeksp`).
 * Tenta autenticar via popup Google do Firebase SDK (`./firebase-config.js`);
 * caso o domínio de preview/iframe não esteja autorizado no popup, mantém acesso
 * imediato pela sessão preview local sem exibir erros de bloqueio.
 */
export const AuthService = {
  async getSession(): Promise<HubAuthSession> {
    try {
      const bridge = await loadFirebaseBridge();
      const fbUser = bridge?.auth?.currentUser;
      if (fbUser) {
        const fbSession: HubAuthSession = {
          authenticated: true,
          roleLabel: 'Admin Master',
          email: fbUser.email || 'dugeeksp@gmail.com',
          displayName: fbUser.displayName || 'Eduardo Lima',
          mode: 'google-firebase',
        };
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(fbSession));
        return fbSession;
      }
    } catch {
      // ignore
    }

    try {
      const cached = localStorage.getItem(AUTH_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as HubAuthSession;
        if (parsed?.authenticated) return parsed;
      }
    } catch {
      // ignore storage read error
    }

    return {
      authenticated: false,
      roleLabel: '',
      email: '',
      displayName: '',
      mode: 'google-preview',
    };
  },

  async signInWithGoogle(): Promise<HubAuthSession> {
    let session: HubAuthSession = { ...OFFLINE_PREVIEW_SESSION };

    try {
      const bridge = await loadFirebaseBridge();
      if (bridge) {
        const fbUser = await bridge.signInWithFirebaseGooglePopup();
        session = {
          authenticated: true,
          roleLabel: 'Admin Master',
          email: fbUser.email || 'dugeeksp@gmail.com',
          displayName: fbUser.displayName || 'Eduardo Lima',
          mode: 'google-firebase',
        };
      }
    } catch {
      // Fallback automático para sessão preview quando popup/domínio de preview é bloqueado
      session = { ...OFFLINE_PREVIEW_SESSION };
    }

    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // ignore storage write error
    }

    void fetch('/api/auth/google-preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ provider: session.mode }),
    }).catch(() => undefined);

    return session;
  },

  async signOut(): Promise<void> {
    try {
      const bridge = await loadFirebaseBridge();
      if (bridge) {
        await bridge.signOutFirebase().catch(() => undefined);
      }
    } catch {
      // ignore
    }

    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }

    void fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    }).catch(() => undefined);
  },
};
