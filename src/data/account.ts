/**
 * Conta do usuário — espaço reservado para o futuro login.
 *
 * Hoje só existe a conta local (dados neste aparelho, sem login). Quando o login com banco
 * de dados for adicionado, basta criar um novo `AccountProvider` (ex.: Supabase/Firebase) com
 * a mesma interface e um motor de sincronização que use `repository.subscribe()`,
 * `repository.snapshot()` e `repository.replaceAll()`. As telas não precisam mudar.
 */

export interface AccountUser {
  id: string;
  displayName?: string;
  email?: string;
  photoUrl?: string;
  provider: 'local' | (string & {});
}

export interface AccountProvider {
  /** `local`: dados só no aparelho. `remote`: conta com servidor. */
  readonly kind: 'local' | 'remote';
  getCurrentUser(): AccountUser | null;
  signIn?(): Promise<AccountUser>;
  signOut?(): Promise<void>;
}

/** Motor de sincronização com o servidor (a implementar junto com o login). */
export interface SyncAdapter {
  /** Envia ao servidor as entidades alteradas localmente. */
  push(changes: { entity: string; updatedAt: string; value: unknown }[]): Promise<void>;
  /** Busca do servidor o que mudou desde `since` (ISO). */
  pull(since: string | null): Promise<{ entity: string; updatedAt: string; value: unknown }[]>;
}

export const localAccountProvider: AccountProvider = {
  kind: 'local',
  getCurrentUser: () => ({ id: 'local-device', provider: 'local' })
};
