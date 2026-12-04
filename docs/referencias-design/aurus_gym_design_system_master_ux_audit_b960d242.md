# AURUS GYM — SISTEMA DE DESIGN & ESPECIFICAÇÃO DE PRODUTO
**Versão:** 3.0.0 (Master Release)  
**Papel:** Diretor de Design de Produto Digital  
**Público-alvo:** Engenharia Frontend (React Native / React Mobile) & Design System Team

---

## 1. FUNDAMENTOS VISUAIS E IDENTIDADE

### 1.1 Paleta de Cores (Tokens Semânticos)
A paleta foi rigorosamente calibrada para telas OLED/AMOLED, oferecendo profundidade e eliminando reflexos excessivos em ambientes de treino.

| Token | Hex | Função / Aplicação |
|---|---|---|
| `bg-app` | `#08090C` | Fundo principal da aplicação (Preto Profundo) |
| `surface-lowest` | `#0D0E12` | Camada inferior para campos de entrada e áreas inset |
| `surface-base` | `#13151A` | Superfície primária de cartões e listas |
| `surface-elevated`| `#1A1D24` | Superfície elevada para cabeçalhos, tooltips e estados suspensos |
| `surface-border` | `#242832` | Bordas discretas de cartões e divisores sutis |
| `brand-gold` | `#D4AF37` | Acento metálico de alta relevância (Ações primárias, PRs, tabs ativas) |
| `brand-gold-hover`| `#E5C158` | Estado ativo/hover em botões principais |
| `brand-gold-muted`| `rgba(212, 175, 55, 0.15)` | Fundos sutis para chips ativos e seletores |
| `text-primary` | `#F4F5F7` | Marfim para títulos e textos de leitura primária |
| `text-secondary` | `#9CA3AF` | Grafite claro para rótulos, subtítulos e instruções |
| `text-muted` | `#6B7280` | Metadados, datas e estados secundários |
| `status-success` | `#10B981` | Conclusão de séries, sincronização ativa |
| `status-warning` | `#F59E0B` | Alertas de conexão e recuperação |
| `status-danger` | `#EF4444` | Exclusão deliberada, descarte de treino com confirmação |

---

### 1.2 Tipografia e Escala de Leitura

1. **Fonte Principal:** `Manrope` (Google Fonts)
   - Uso: 100% da interface do usuário (títulos, corpos, botões, campos, menus, notificações).
   - Pesos: Medium (500), SemiBold (600), Bold (700).

2. **Fonte Técnica:** `IBM Plex Mono` (Google Fonts)
   - Uso: **Exclusivo** para cronômetros, tempo de descanso, métricas quantitativas de carga (ex: `105 kg`, `01:16`, `6.420 kg`).
   - Regra estrita: Textos explicativos, nomes de exercícios e rótulos NUNCA utilizam monoespaçada.

| Elemento | Família | Tamanho | Peso | Line Height |
|---|---|---|---|---|
| Título de Tela (H1) | Manrope | 24px (1.5rem) | Bold (700) | 1.2 |
| Título de Seção (H2) | Manrope | 18px (1.125rem) | SemiBold (600) | 1.3 |
| Subtítulo / Rótulo | Manrope | 14px (0.875rem) | Medium (500) | 1.4 |
| Corpo de Texto | Manrope | 14px (0.875rem) | Regular / Medium | 1.5 |
| Microcópia / Metadados | Manrope | 12px (0.75rem) | Medium (500) | 1.4 |
| Display Cronômetro | IBM Plex Mono | 36px - 44px | Bold (700) | 1.1 |
| Contador Técnico | IBM Plex Mono | 16px - 20px | SemiBold (600) | 1.2 |

---

## 2. AUDITORIA DE UX WRITING E TERMINOLOGIA OFICIAL

Eliminamos termos em inglês desnecessários, expressões motivacionais vazias e caracteres decorativos (`//`, `•••`). A terminologia foi 100% unificada em português natural do Brasil:

### Tabela de Padronização de Termos
| Termo Anterior / Variação | Termo Oficial Padronizado | Justificativa |
|---|---|---|
| *Home / Painel / Feed* | **Início** | Navegação principal clara |
| *Arena / Executar / Modo Arena* | **Treinar** | Aba de execução e ação direta |
| *Analytics / Progresso / Desempenho* | **Evolução** | Histórico e progressão pessoal |
| *Library / Movimentos / Catálogo* | **Exercícios** | Diretório e banco de dados biomecânico |
| *Conta / Ajustes Pessoais* | **Perfil** | Central de preferências e identidade |
| *Ficha / Divisão / Treinos Programados* | **Minha rotina** | Visão semanal estruturada |
| *Treino com IA / Algoritmo* | **Coach IA** | Assistente técnico consultivo |
| *Biometria 3D / Scanner Anatômico* | **Scanner 3D** | Mapeamento corporal voluntário |
| *Start / Começar Sessão* | **Iniciar treino** | Gatilho para início da cronometragem |
| *Feito / Check / Salvar Set* | **Concluir série** | Confirmação da carga e repetições |
| *Encerrar / Concluir Treino* | **Finalizar treino** | Fechamento da sessão com resumo |
| *Salvar / Confirmar Mudanças* | **Salvar alterações** | Ação padrão para formulários |

---

## 3. AUDITORIA DE DESIGN SYSTEM E COMPONENTES ERGONÔMICOS

### 3.1 Botões e Ações Táteis
- **Área Mínima de Toque:** 48x48px (padrão WCAG e Human Interface Guidelines para celulares).
- **Botão Primário (CTA Ouro):**
  - Fundo: `#D4AF37`, Texto: `#08090C` (Preto profundo para máximo contraste 11:1).
  - Altura: 52px, `border-radius: 12px`, Peso: Bold (700).
- **Botão Secundário (Grafite / Neutro):**
  - Fundo: `#1A1D24`, Borda: `1px solid #242832`, Texto: `#F4F5F7`.
- **Botão de Perigo / Exclusão:**
  - Fundo: `rgba(239, 68, 68, 0.12)`, Borda: `1px solid rgba(239, 68, 68, 0.3)`, Texto: `#EF4444`.

### 3.2 Campos e Formulários
- Labels sempre explícitos acima do campo (nunca apenas placeholders que somem ao digitar).
- Altura do campo: 48px com preenchimento interno confortável (16px horizontal).
- Feedback visual de foco: contorno dourado de 1.5px (`#D4AF37`).
- Teclado numérico: botões de incremento tátil `[-2.5]`, `[-]`, `[+]`, `[+2.5]` para operação com luvas ou suor no chão da academia.

### 3.3 Navegação e Safe Areas
- **Barra de Navegação Inferior (Bottom Bar):**
  - Altura fixa: 64px + `env(safe-area-inset-bottom)`.
  - 5 abas fixas com ícones e rótulos legíveis: **Início**, **Treinar**, **Evolução**, **Exercícios**, **Perfil**.
  - Aba ativa: Ícone e texto em `#D4AF37`, indicador sutil de seleção.
  - Preenchimento inferior das telas com rolagem: padding inferior de `96px` para garantir que nenhum botão ou card fique oculto atrás da barra.

---

## 4. MAPEAMENTO DE FLUXOS DO PROTÓTIPO

1. **Fluxo Principal de Execução de Treino:**
   `Início` → Clica em *"Iniciar treino"* → `Treinar (Em Andamento)` → Clica na série ativa → `Registro de Séries` → Toca em *"Concluir série"* → `Descanso Ativo` (cronômetro regressivo) → Ao completar todas as séries → `Finalizar treino` → `Resumo do Treino Concluído`.

2. **Fluxo de Acompanhamento e Métricas:**
   `Início` → Clica na aba `Evolução` → `Visão Geral` → Seleciona período ou exercício → `Histórico de Treinos` → Toca em um exercício (ex: Supino) → `Detalhes do Exercício`.

3. **Fluxo da Biblioteca e Customização:**
   `Início` → Clica na aba `Exercícios` → `Biblioteca Geral` → Busca ou filtra por grupo → `Detalhes do Exercício` → *"Adicionar à Rotina"*.

4. **Fluxo de Inteligência e Rotina:**
   `Início` → Acessa *"Coach IA"* → Envia pergunta ou seleciona sugestão → Sugestão de ajuste → *"Ajustar treino com IA"* (Prévia comparativa com justificativa biomecânica) → *"Aplicar alterações"* → `Minha rotina` atualizada.

5. **Fluxo de Configurações e Backup:**
   `Perfil` → *"Configurações"* → Ajustes de áudio, tema e vibração → *"Integrações"* (Google Agenda e sensores) → *"Dados e backup"* (Exportação em JSON/CSV e soberania de dados).

---

## 5. ESPECIFICAÇÃO DE IMPLEMENTAÇÃO REACT

```tsx
// Exemplo de tokens essenciais em Tailwind CSS / React Native StyleSheet
export const AurusTheme = {
  colors: {
    background: '#08090C',
    surface: {
      lowest: '#0D0E12',
      base: '#13151A',
      elevated: '#1A1D24',
      border: '#242832',
    },
    brand: {
      gold: '#D4AF37',
      goldHover: '#E5C158',
      goldMuted: 'rgba(212, 175, 55, 0.15)',
    },
    text: {
      primary: '#F4F5F7',
      secondary: '#9CA3AF',
      muted: '#6B7280',
    },
    status: {
      success: '#10B981',
      warning: '#F59E0B',
      danger: '#EF4444',
    }
  },
  typography: {
    fontFamilyUi: 'Manrope, sans-serif',
    fontFamilyMono: 'IBM Plex Mono, monospace',
  }
};
```
