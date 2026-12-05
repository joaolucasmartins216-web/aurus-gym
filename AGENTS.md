# Guia para IAs e pessoas que mexem neste projeto

Leia isto antes de alterar qualquer coisa. Detalhes de instalação e comandos: [README.md](README.md).

## O que é

AURUS GYM: app de musculação para Android, **100% offline**. Os dados ficam no celular.
Feito em React + TypeScript + Vite + Tailwind 4, empacotado com Capacitor 8
(pacote `com.aurusgym.app`). O dono não é programador: escreva textos do app em
português do Brasil simples.

## Regras do produto (decididas pelo dono)

- **Simples primeiro.** Uma ação principal por tela. Nada de jargão ou nomes inventados
  (proibido: "Índice Adônis", "Φ", "McCallum", "biomecânico", "Híbrido de Simetria",
  "Arquiteto IA", RPE, cadência 3-0-1-0). Diga "peso", "repetições", "descanso".
- **Sem "cara de IA":** sem degradês decorativos, sem brilhos, sem emoji, sem rótulos em
  CAIXA ALTA espaçada, sem cartão dentro de cartão. Dourado só no botão principal e no
  que já foi concluído.
- **4 abas:** Hoje, Treino, Progresso, Perfil. A estátua 3D e a proporção ideal ficam só em
  Progresso, explicadas em frases curtas.
- **Sem chat de "Coach IA".** No treino existe apenas "Trocar exercício".
- Visual: fundo ônix `#0B0A09`, superfícies `#151311`, texto `#F3EEE4`, texto secundário
  `#A39B8E`, dourado `#C9A961`. Fonte Manrope. Toques de no mínimo 44 px.

## Regras técnicas

- **Dados:** toda leitura/gravação passa por `repository` em `src/data/`. Nunca use
  `localStorage` direto. Não mude o formato das chaves `aureus_*_v2` nem do backup JSON
  (backups antigos dos usuários precisam continuar funcionando).
- **Regras puras** ficam em `src/utils/` e `src/app/workoutPlan.ts`, com testes `*.test.ts`.
- **Estado da tela principal:** `src/App.tsx` + hooks em `src/app/`.
- Login e nuvem ainda não existem: os pontos de encaixe são `AccountProvider` e
  `SyncAdapter` em `src/data/account.ts`.
- Nunca adicione chaves, senhas ou serviços online sem o dono pedir.

## Antes de entregar qualquer mudança

```
npm run check        # tipos + testes + build (precisa passar)
npm run android:apk  # gera apk/AURUS-GYM-<versão>-teste.apk (precisa de Java 21 + Android SDK)
```

Não envie para o git: `apk/`, `dist/`, `node_modules/`, `android/local.properties`.
Commits em português, curtos, dizendo o que mudou para o usuário.
