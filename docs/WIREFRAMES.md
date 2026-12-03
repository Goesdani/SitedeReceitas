# Wireframes Responsivos e Estados de Interface — ChefIA

Este documento descreve a organização visual das telas do **ChefIA** em diferentes larguras de dispositivo e os estados alternativos tratados pela interface.

## 1. Estrutura Desktop (`>= 1024px` — Breakpoint `lg:`)

- **Coluna Esquerda Fixa (`w-72`):** Marca **ChefIA**, menu de navegação (`Minhas Receitas`, `Nova Receita`, `Como Funciona`), identificação da dupla e botão `Restaurar Receitas Iniciais`.
- **Cabeçalho Superior (`sticky`):** Caminho atual (*breadcrumb*), título da página, etiqueta de referência (`15 min/etapa`) e botão `Modo Escuro` / `Modo Claro`.
- **Área Central (`max-w-6xl`):**
  1. **Banner Planejamento do Cardápio:** Quantidade de receitas selecionadas, rendimento total em porções, tempo acumulado em minutos e botão `Limpar`.
  2. **Catálogo Culinário:** Barra de busca (`8 colunas`) + filtro por tempo (`4 colunas`) e grade de cartões em **3 colunas** (`grid-cols-3`).

## 2. Estrutura Mobile (`< 640px` — Telas Estreitas)

- **Navegação Superior Empilhada:** A barra lateral adapta-se para `w-full` no topo da página antes do conteúdo.
- **Controles em Largura Total:** O campo de busca, o filtro de tempo e os cartões de receitas passam para **1 coluna** (`grid-cols-1`), evitando rolagem horizontal e mantendo botões grandes para toque.

## 3. Tela de Detalhes e Rotas Filhas (`#/receitas/:id`)

- **Barra de Ação:** Botão `← Voltar para Minhas Receitas` à esquerda e controle numérico de `Porções` (`−`, campo numérico, `+`) à direita.
- **Cartão da Receita:** Badges de rendimento, fator de escala (`Ex: 2.00x`) e classificação (`Rápida`, `Moderada` ou `Demorada`), seguidos pelas abas `Visão Geral`, `Ingredientes` e `Modo de Preparo (6 Etapas)`.
- **Conteúdo Dividido (`12 colunas`):** *Mise en Place* (`5 colunas`) com checkboxes de separação e *Cronograma das 6 Etapas* (`7 colunas`) com destaque âmbar nas etapas acima de `15 min`.
- **Painel de 4 Indicadores (KPIs):** `Tempo Total`, `Média por Etapa`, `Etapas > 15 min` e `Classificação`.

## 4. Estados Alternativos Validados

- **Estado Vazio:** Quando nenhuma receita corresponde ao filtro/busca ou a lista é esvaziada, exibe aviso claro com botões `Limpar Busca` e `Restaurar Iniciais`.
- **Estado de Carregamento:** Faixa com indicador giratório (`role="status"`, `aria-live="polite"`) durante operações assíncronas.
- **Estado de Erro e Fallback:** Alerta visual (`role="alert"`) com botão `Tentar Novamente` em caso de falha de requisição, além de tela dedicada quando uma receita ou rota inválida é acessada.
- **Acessibilidade e Tema Escuro:** Suporte completo à variante `dark:` do Tailwind CSS e anéis de foco visíveis (`focus-visible:ring-2`) para navegação por teclado.git