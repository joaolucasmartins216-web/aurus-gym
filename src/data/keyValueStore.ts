/**
 * Armazenamentos de baixo nível usados pelo repositório de dados.
 *
 * - `KeyValueStore`: leitura/escrita síncrona (localStorage da WebView, ou memória em testes).
 * - `DurableBackup`: cópia assíncrona que sobrevive à limpeza da WebView
 *   (SharedPreferences do Android via `@capacitor/preferences`).
 */
import { Preferences } from '@capacitor/preferences';

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface DurableBackup {
  /** Grava (ou apaga, com `null`) uma chave na cópia durável. */
  write(key: string, value: string | null): Promise<void>;
  /** Lê várias chaves da cópia durável. Chaves ausentes vêm como `null`. */
  readMany(keys: string[]): Promise<Record<string, string | null>>;
}

export function createMemoryStore(initial: Record<string, string> = {}): KeyValueStore & {
  dump(): Record<string, string>;
} {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? (data.get(key) as string) : null),
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
    dump: () => Object.fromEntries(data)
  };
}

/** localStorage quando disponível e funcional; senão, memória (Node/testes ou modo privado). */
export function getBrowserStore(): KeyValueStore {
  try {
    if (typeof localStorage !== 'undefined') {
      const probe = '__aurus_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage;
    }
  } catch {
    // localStorage bloqueado: cai para memória
  }
  return createMemoryStore();
}

/** Cópia durável no armazenamento nativo do Android. Na web/testes as chamadas falham em silêncio. */
export const capacitorDurableBackup: DurableBackup = {
  async write(key, value) {
    try {
      if (value === null) {
        await Preferences.remove({ key });
      } else {
        await Preferences.set({ key, value });
      }
    } catch {
      // plugin indisponível (web/Node)
    }
  },
  async readMany(keys) {
    const result: Record<string, string | null> = {};
    for (const key of keys) {
      try {
        const { value } = await Preferences.get({ key });
        result[key] = value ?? null;
      } catch {
        result[key] = null;
      }
    }
    return result;
  }
};
