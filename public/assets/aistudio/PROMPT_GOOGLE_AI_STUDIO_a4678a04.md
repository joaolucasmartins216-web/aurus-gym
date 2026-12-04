# AURUS GYM — Integração visual segura do Google Stitch

Você é um engenheiro frontend sênior especializado em React 19, TypeScript, Tailwind CSS v4, arquitetura de estados e UX mobile-first.

O projeto aberto neste Google AI Studio é um aplicativo FUNCIONAL de treinos chamado anteriormente AUREUS. Desejo atualizar o nome de exibição para **AURUS GYM** e implementar progressivamente o novo design criado no Google Stitch, SEM reconstruir o app e SEM perder funcionalidades ou dados.

## Materiais anexados

Use o ZIP de referência visual organizado em duas pastas:
- `01_inicio/code.html` e `01_inicio/screen.png`: referência de Dashboard (Início).
- `02_treinar/code.html` e `02_treinar/screen.png`: referência visual da Arena (Treinar), **não autorizada para implementação nesta primeira etapa**.
- `DESIGN.md`: referência de design system compartilhada.
- `GUIA_IMPLEMENTACAO.md`: ressalvas e correspondências com o código existente.

ATENÇÃO: `code.html` foi exportado pelo Stitch com HTML estático, Tailwind CDN e dados/JavaScript DEMONSTRATIVOS. Não copie scripts, setInterval, dados fixos, `alert`, APIs de DOM ou código HTML inteiro diretamente para o projeto React.

## Passo inicial obrigatório

Antes de modificar qualquer arquivo, examine os arquivos atuais `src/App.tsx`, `src/components/Header.tsx`, `src/components/BottomNav.tsx`, `src/components/DashboardHomeView.tsx`, `src/components/ArenaView.tsx`, `src/components/Sidebar.tsx`, `src/index.css`, `src/utils/storage.ts` e os tipos. Identifique os props, callbacks e dados reais disponíveis. Respeite toda a arquitetura atual e os componentes do Scanner 3D, Coach IA, Evolution, Google Workspace, configurações e backup.

## ETAPA A — Execute AGORA somente branding, design system e Dashboard

1. Altere **somente textos e identidade visível da marca** de AUREUS para **AURUS GYM**, onde apropriado. NÃO renomeie as chaves de localStorage `aureus_*`, nem altere nomes internos, formato do backup JSON, IDs, APIs, variáveis de ambiente ou contratos de dados só por causa da mudança da marca.
2. Implemente os tokens visuais com base no `DESIGN.md`: `#07080A` fundo principal, `#14161B` grafite para cartões, `#1B1E24` para superfícies elevadas, `#D4AF37` dourado metálico, `#F5F1E8` texto principal, `#9BA0AA` texto auxiliar e `#10B981` para sucesso. O HTML gerado usa alguns tons diferentes (`#121316`, `#F2CA50`); unifique os tokens conforme a identidade preto/grafite/dourado, sem aplicar dezenas de cores literais divergentes.
3. Adapte a **composição visual** de `01_inicio/screen.png` para `DashboardHomeView.tsx` e demais componentes estritamente necessários. Reaproveite o estado e os cálculos existentes; melhore cabeçalho, seção do treino, calendário semanal, cartões de resumo, estados vazios e hierarquia de ações.
4. Todos os textos, títulos e botões devem estar em português brasileiro. O conteúdo visual deve ser alimentado por `profile`, `metrics`, `dynamicWorkouts`, `currentDayWorkout`, `workoutHistory`, `checkins`, `lastExerciseWeights` e demais dados reais. Não copie números fictícios do Stitch como 95 kg, 1.344, 86,8%, 3.840 kg, 6 treinos, semana 42, 18:30 ou recordes de exemplo.
5. Não trate valores padrão/semente como medições verificadas do usuário. Mostre estado inicial, rótulos demonstrativos ou ausência de dados conforme o cadastro. Não misture simulações e histórico real. Priorize métricas de TREINAMENTO e não notas de aparência corporal.
6. Crie um ícone/logo simples em SVG/CSS local ou com recursos disponíveis; não dependa das URLs externas de imagens do Stitch (o logotipo aparece quebrado na captura). Não use foto de perfil de outra pessoa como se fosse do usuário; prefira iniciais ou avatar genérico se não houver foto fornecida.
7. Adapte o cabeçalho e a barra inferior à estética Stitch, preservando a navegação existente e seus destinos funcionais. Por enquanto a aba Exercícios usa a central de IA e Perfil usa o questionário; não anuncie biblioteca nem central de perfil como concluídas. Evite duas navegações concorrentes.
8. Corrija limitações da referência visual: não use `user-scalable=no`, não bloqueie zoom, não imponha `min-height: max(884px, 100dvh)`, garanta alvos de toque acessíveis (pelo menos 44px nas principais ações), respeite safe areas e espaço para a navegação fixa. Teste componentes em 360px, 375px, 390px, 412px e 430px. Evite truncar textos essenciais ou permitir sobreposição de cartões e controles.
9. Use React/TypeScript, Tailwind v4 e `lucide-react` existentes. NÃO introduza a dependência de Tailwind CDN nem Material Symbols CDN do Stitch. Se Geist não estiver disponível, use fallback adequado sem quebrar a aplicação.
10. Mantenha `ArenaView.tsx` e a lógica dos cronômetros INALTERADOS nesta etapa. O design `02_treinar/` será implementado separadamente após revisão.

## Validação

Execute os scripts que existem em `package.json`, especialmente `npm run build` e `npm run lint` (ou equivalentes disponíveis). Confira: funcionamento dos 5 destinos da barra inferior, Dashboard com dados e sem dados, botão Iniciar Treino, persistência dos dados existentes, check-ins, import/export JSON e ausência de rolagem horizontal acidental nas larguras mobile. Informe testes realmente executados, sem alegar testes que não foram realizados.

Ao concluir, entregue: (a) lista de arquivos modificados, (b) resumo visual do antes/depois, (c) verificações executadas e resultados, (d) riscos ou pendências. PARE depois da ETAPA A. **Não avance para a integração da Arena nem para as outras telas sem minha autorização.**

## Preparação para ETAPA B (ainda NÃO executar)

A próxima etapa adaptará o visual `02_treinar/` à Arena existente, preservando `sessionSets`, seleção de exercícios, mobilidade/hipertrofia/cardio, cronômetro de sessão, descanso, IA, adição/troca de exercícios e finalização. Os temporizadores JS do Stitch são protótipos e jamais devem substituir a lógica real. A Etapa B precisará de persistência e retomada seguras, cálculo de tempo por timestamps, proteção contra duplicidade de registros e testes após minimizar/bloquear a tela.
