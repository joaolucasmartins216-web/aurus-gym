# AURUS GYM

App de musculação com análise de proporção áurea (Índice de Adonis e McCallum),
treino guiado, evolução e scanner corporal 3D. Feito em React + TypeScript + Vite,
empacotado para Android com Capacitor.

**Funciona 100% offline:** todos os dados ficam salvos no próprio celular
(`localStorage` espelhado no armazenamento nativo do Android via `@capacitor/preferences`).

## Rodar no computador

```powershell
npm install
npm run dev
```

Abra o endereço que aparecer (ex.: `http://localhost:5173`). Para ver como no celular,
use o modo de dispositivo móvel do navegador (F12 → ícone de celular).

O comando também mostra um endereço de rede (ex.: `http://192.168.x.x:5173`): abrindo-o
no navegador do celular, na mesma rede Wi‑Fi, dá para testar sem gerar APK.

## Verificar antes de gerar o APK

```powershell
npm run check
```

Roda a checagem de tipos, os testes e a compilação.

## Gerar e instalar o APK (Android)

Pré-requisito: [Android Studio](https://developer.android.com/studio) instalado
(ele traz o Java e o Android SDK).

```powershell
npm run android:sync
npm run android:open
```

No Android Studio: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**, ou conecte o
celular por USB (com depuração USB ativada) e clique em **Run**.

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `src/components/` | Telas e componentes visuais |
| `src/utils/` | Regras de negócio puras (cálculos, sessão de treino, evolução, catálogo) e seus testes |
| `src/data/` | Camada de dados: repositório único (`repository.get/set`), backup/CSV e contratos de conta/sincronização para o futuro login |
| `src/utils/localCoachEngine.ts` | Coach offline (gera treinos, troca exercícios, responde dúvidas) |
| `src/utils/capacitorBridge.ts` | Integração com o Android (botão voltar, teclado, barra de status, exportar arquivos) |
| `android/` | Projeto nativo Android gerado pelo Capacitor |
| `docs/` | Referências de design e capturas da versão do Google AI Studio (não entram no app) |

## Dados e futuro login

As telas nunca acessam `localStorage` direto: tudo passa por `repository` (`src/data`).
Para adicionar login com banco de dados no futuro:

1. Implementar um `AccountProvider` (ex.: Supabase/Firebase) — interface em `src/data/account.ts`.
2. Implementar um `SyncAdapter` (push/pull) e ligá-lo a `repository.subscribe()`;
   `repository.getMeta().updatedAt` diz quando cada dado mudou (para resolver conflitos).
3. No primeiro login: `repository.snapshot()` para enviar tudo; `repository.replaceAll()` para baixar.
