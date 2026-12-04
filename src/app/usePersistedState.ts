import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { repository, type EntityMap } from '../data';

/**
 * Estado React ligado a uma entidade do repositório: nasce com o valor salvo e grava
 * a cada mudança (o repositório ignora gravações sem alteração).
 */
export function usePersistedState<K extends keyof EntityMap>(
  key: K
): [EntityMap[K], Dispatch<SetStateAction<EntityMap[K]>>] {
  const [value, setValue] = useState<EntityMap[K]>(() => repository.get(key));

  useEffect(() => {
    repository.set(key, value);
  }, [key, value]);

  return [value, setValue];
}
