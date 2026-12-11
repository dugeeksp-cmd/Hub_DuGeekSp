import type { EncryptedCipherEnvelope } from '../types';

const PBKDF2_ITERATIONS = 310_000;
const SALT_BYTE_LENGTH = 16;
const IV_BYTE_LENGTH = 12;
const VERIFIER_PREFIX = 'DUGEEKSP_VAULT_VERIFIED::';

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function assertWebCrypto(): Crypto {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Web Crypto API indisponível neste navegador ou contexto inseguro.');
  }
  return window.crypto;
}

/**
 * Módulo isolado de Criptografia Ponta-a-Ponta no Cliente:
 * - PBKDF2 com SHA-256 e 310.000 iterações
 * - Chave derivada com extractable: false (nunca exportável da RAM)
 * - AES-GCM 256 bits com IV aleatório de 96 bits por operação
 */
export const VaultCryptoService = {
  generateSaltBase64(): string {
    const cryptoApi = assertWebCrypto();
    const salt = new Uint8Array(SALT_BYTE_LENGTH);
    cryptoApi.getRandomValues(salt);
    return toBase64(salt);
  },

  async deriveNonExtractableKey(password: string, saltBase64: string): Promise<CryptoKey> {
    const cryptoApi = assertWebCrypto();
    const encoder = new TextEncoder();
    const keyMaterial = await cryptoApi.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    const saltBytes = fromBase64(saltBase64);
    const saltBuffer = saltBytes.buffer.slice(
      saltBytes.byteOffset,
      saltBytes.byteOffset + saltBytes.byteLength
    ) as ArrayBuffer;

    return cryptoApi.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBuffer,
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false, // Chave nunca exportável para proteção em RAM
      ['encrypt', 'decrypt']
    );
  },

  async encryptJson<T>(key: CryptoKey, data: T): Promise<EncryptedCipherEnvelope> {
    const cryptoApi = assertWebCrypto();
    const iv = new Uint8Array(IV_BYTE_LENGTH);
    cryptoApi.getRandomValues(iv);

    const encoded = new TextEncoder().encode(JSON.stringify(data));
    const encryptedBuffer = await cryptoApi.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoded
    );

    return {
      iv: toBase64(iv),
      ciphertext: toBase64(new Uint8Array(encryptedBuffer)),
    };
  },

  async decryptJson<T>(key: CryptoKey, envelope: EncryptedCipherEnvelope): Promise<T> {
    const cryptoApi = assertWebCrypto();
    const ivBytes = fromBase64(envelope.iv);
    const cipherBytes = fromBase64(envelope.ciphertext);

    const ivBuf = ivBytes.buffer.slice(
      ivBytes.byteOffset,
      ivBytes.byteOffset + ivBytes.byteLength
    ) as ArrayBuffer;
    const cipherBuf = cipherBytes.buffer.slice(
      cipherBytes.byteOffset,
      cipherBytes.byteOffset + cipherBytes.byteLength
    ) as ArrayBuffer;

    const decryptedBuffer = await cryptoApi.subtle.decrypt(
      { name: 'AES-GCM', iv: ivBuf },
      key,
      cipherBuf
    );

    const decoded = new TextDecoder().decode(decryptedBuffer);
    return JSON.parse(decoded) as T;
  },

  async createVerifier(key: CryptoKey, vaultName: string): Promise<EncryptedCipherEnvelope> {
    return this.encryptJson(key, {
      marker: `${VERIFIER_PREFIX}${vaultName}`,
      createdAt: new Date().toISOString(),
    });
  },

  async verifyKeyWithEnvelope(
    key: CryptoKey,
    vaultName: string,
    verificador: EncryptedCipherEnvelope
  ): Promise<boolean> {
    try {
      const parsed = await this.decryptJson<{ marker?: string }>(key, verificador);
      return parsed?.marker === `${VERIFIER_PREFIX}${vaultName}`;
    } catch {
      return false;
    }
  },

  /**
   * Gera senha forte criptograficamente aleatória com letras, números e símbolos.
   */
  generateStrongPassword(length = 20): string {
    const cryptoApi = assertWebCrypto();
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const digits = '23456789';
    const symbols = '!@#$%&*_-+=?';
    const all = upper + lower + digits + symbols;

    const pick = (pool: string): string => {
      const arr = new Uint32Array(1);
      cryptoApi.getRandomValues(arr);
      return pool[arr[0] % pool.length];
    };

    const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
    for (let i = chars.length; i < length; i++) {
      chars.push(pick(all));
    }

    // Embaralhamento Fisher-Yates com CSPRNG
    for (let i = chars.length - 1; i > 0; i--) {
      const arr = new Uint32Array(1);
      cryptoApi.getRandomValues(arr);
      const j = arr[0] % (i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
  },
};
