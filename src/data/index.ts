/**
 * Ponto de entrada da camada de dados. As telas importam daqui, nunca de localStorage direto.
 */
import { capacitorDurableBackup, getBrowserStore } from './keyValueStore';
import { createRepository } from './repository';

export const repository = createRepository({
  store: getBrowserStore(),
  durable: capacitorDurableBackup
});

/**
 * Prepara os dados antes de desenhar a tela: restaura do armazenamento nativo do Android o que
 * a WebView tiver perdido. Precisa terminar ANTES de montar a interface; do contrário os valores
 * padrão da tela poderiam sobrescrever o backup nativo.
 */
export async function initDataLayer(): Promise<void> {
  try {
    await repository.restoreFromDurableBackup();
  } catch (e) {
    console.warn('Não foi possível restaurar o backup nativo:', e);
  }
}

export * from './repository';
export * from './backup';
export * from './account';
