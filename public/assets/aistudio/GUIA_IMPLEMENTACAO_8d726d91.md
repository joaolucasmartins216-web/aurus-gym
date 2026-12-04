# AURUS GYM — Handoff visual Stitch → Google AI Studio

## Conteúdo

- `01_inicio/screen.png`, `01_inicio/code.html`: Dashboard Início.
- `02_treinar/screen.png`, `02_treinar/code.html`: Arena Treinar.
- `DESIGN.md`: especificação idêntica nas duas exportações do Stitch.
- `PROMPT_GOOGLE_AI_STUDIO.md`: roteiro de implementação em etapas, começando por branding e Dashboard.

## Limitações verificadas

1. Estas exportações contêm **somente duas telas**, não um projeto completo com as áreas Evolução, Biblioteca de Exercícios e Perfil.
2. `code.html` é protótipo visual HTML, contém Tailwind CDN e Material Symbols e não deve ser colado diretamente em React/TypeScript.
3. O Dashboard usa nomes, números e horários de exemplo; não transformá-los em dados reais.
4. A Arena usa JavaScript local (`setInterval`, contadores em memória, `alert`, `location.reload`) e não garante persistência, precisão sob suspensão do navegador nem prevenção de duplicação.
5. O logo externo não carregou na captura; substituir por recurso local ou fallback seguro.
6. Há divergência entre os tokens no texto de `DESIGN.md` (#07080A e #D4AF37) e o HTML exportado (#121316 e #F2CA50). Padronizar a identidade escolhida.
7. O HTML inclui viewport `user-scalable=no`; retirar para permitir ampliação e acessibilidade.
8. Alguns exemplos visuais são densos em informações e pedem validação em 360–430px, atenção a safe areas, teclado, botões e navegação fixa.

## Projeto atual (ZIP AUREUS verificado)

React 19, TypeScript, Vite 8, Tailwind CSS v4, lucide-react. Navegação gerida em `src/App.tsx` e `src/components/BottomNav.tsx`. Dashboard atual em `src/components/DashboardHomeView.tsx`; Arena atual em `src/components/ArenaView.tsx`. Persistência em `src/utils/storage.ts`. Integrar através das props e callbacks existentes, sem modificar contratos inadvertidamente.

**Compatibilidade crítica:** os nomes de armazenamento `aureus_*` são identificadores internos e devem ser preservados mesmo se a marca visível passar a AURUS GYM. Evitar apagar histórico, medidas, pesos registrados e integração Google.

## Próximos designs ainda necessários no Stitch

Evolução, Exercícios e Perfil (e, depois, Coach IA, Scanner 3D, onboarding e configurações), com estados vazios, carregamento e erros.
