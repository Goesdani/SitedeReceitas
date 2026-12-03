# Arquitetura do Sistema — ChefIA

**Projeto Final — Desenvolvimento Front-End (TSI 2º Período)**  
**Autores:** Daniel Augusto Silva de Góes & Maria da Guia Ferreira da Silva

## 1. Visão Geral e Camadas da Aplicação

O **ChefIA** adota uma arquitetura modular em **TypeScript estrito** dividida em quatro camadas principais:

1. **Camada de Apresentação (`src/index.html`, `src/input.css`, `src/components/`):** Responsável pela interface visual com Tailwind CSS e pelos componentes filhos (`BibliotecaItem`, `IngredienteItem` e `EtapaItem`).
2. **Orquestração e Roteamento (`src/script.ts`, `src/core/router.ts`):** Gerencia a navegação SPA sem recarregamento de página e conecta os eventos da interface ao serviço principal.
3. **Serviço de Domínio (`src/services/ReceitasService.ts`):** Instância única (*Singleton*) injetada via `inject()`, concentrando as regras de negócio, `Signals` (`signal`, `computed`, `effect`) e o stream reativo `RxJS` de busca.
4. **Infraestrutura e Persistência (`src/core/httpClient.ts`):** Camada tipada de comunicação (`GET`, `POST`, `PUT`) respaldada pelo `localStorage`.

## 2. Fluxos Principais da Aplicação

- **Fluxo Unidirecional entre Componentes:** O orquestrador lê os estados derivados e envia dados imutáveis para baixo (`BibliotecaItemInput`, `IngredienteItemInput`, `EtapaItemInput`). Os componentes filhos notificam ações para cima via `CustomEvent` (`chefia:alternar-cardapio`, `chefia:remover-receita`, `chefia:alternar-ingrediente`).
- **Fluxo Reativo de Busca (RxJS):** O campo de pesquisa alimenta `termoBusca$`, passa por `debounceTime(300)`, `map` e `distinctUntilChanged`, e usa `switchMap` para cancelar requisições anteriores pendentes, protegido por `catchError`.
- **Fluxo de Estado Derivado (Signals):** Alterações em `porcoesDesejadas` ou `cardapioIds` recalculam automaticamente `metricasAtiva` e `resumoCardapio` via `computed`, disparando os `effect` que atualizam a tela e salvam no `localStorage`.

## 3. Mapa de Rotas SPA (`src/core/router.ts`)

| Caminho (`Hash URL`) | Visão | Parâmetros / Sub-rotas | Comportamento |
| :--- | :--- | :--- | :--- |
| `#/` ou `#/receitas` | `view-lista` | — | Exibe planejamento do cardápio, busca, filtro por tempo e catálogo. |
| `#/receitas/:id/visao-geral` | `view-detalhe` | `:id` (numérico) | Exibe cabeçalho, ajuste de porções, ingredientes e etapas lado a lado. |
| `#/receitas/:id/ingredientes` | `view-detalhe` | `:id` + rota filha | Foca na coluna de *Mise en Place* (checklist de ingredientes). |
| `#/receitas/:id/etapas` | `view-detalhe` | `:id` + rota filha | Foca no cronograma das 6 etapas e nos 4 indicadores (KPIs). |
| `#/nova-receita` | `view-nova` | — | Formulário validado para cadastrar nova receita com 6 etapas. |
| `#/escopo` | `view-escopo` | — | Explica as regras de padronização e faixas de tempo. |
| `#/**` (Fallback) | `view-nao-encontrada` | Qualquer rota inválida | Exibe página 404 amigável com botão de retorno para `#/receitas`. |

## 4. Modelo de Dados (TypeScript)

- **`Ingrediente`:** `quantidade` (`number`), `unidade` (`string`), `nome` (`string`) e `observacao` (`string` opcional).
- **`Etapa`:** `nome` (`string`) e `tempo` (`number` em minutos, com referência de até 15 min).
- **`Receita`:** `id` (`number` somente leitura), `titulo` (`string`), `porcoesBase` (`number`), `cuidados` (`string`), `ingredientes` (`Ingrediente[]`) e `etapas` (`Etapa[]` com 6 etapas).