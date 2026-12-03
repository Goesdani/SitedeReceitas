# Backlog Priorizado — ChefIA

A priorização deste backlog segue a técnica **MoSCoW** (*Must Have*, *Should Have*, *Could Have*, *Won't Have neste ciclo*), equilibrando valor direto ao usuário na cozinha, estabilidade técnica e critérios de avaliação da disciplina.

---

## 1. Matriz de Priorização MoSCoW

| ID | História de Usuário | Prioridade | Status |
| :--- | :--- | :--- | :--- |
| **US-01** | Como usuário, quero visualizar minhas receitas organizadas com tempo total, rendimento base e classificação para escolher o que preparar. | **Must Have** | Concluído |
| **US-02** | Como usuário, quero alterar o número de porções de uma receita e ver todos os ingredientes recalculados proporcionalmente. | **Must Have** | Concluído |
| **US-03** | Como usuário, quero acompanhar as 6 etapas da receita com destaque visual nas etapas acima de 15 minutos para evitar gargalos. | **Must Have** | Concluído |
| **US-04** | Como usuário, quero cadastrar novas receitas com ingredientes e tempos das 6 etapas e mantê-las salvas localmente. | **Must Have** | Concluído |
| **US-05** | Como usuário, quero buscar receitas por nome ou ingrediente e filtrar por faixa de tempo sem travar a digitação. | **Should Have** | Concluído |
| **US-06** | Como planejador de refeições, quero selecionar múltiplas receitas para o cardápio e ver a soma total de porções e minutos. | **Should Have** | Concluído |
| **US-07** | Como usuário na cozinha, quero alternar entre Modo Claro e Modo Escuro e marcar ingredientes já separados na bancada. | **Could Have** | Concluído |
| **US-08** | Como usuário, quero que a aplicação lide de forma clara com lista vazia, falha de rede ou rota inexistente sem quebrar a tela. | **Must Have** | Concluído |

---

## 2. Detalhamento das Histórias e Critérios de Aceite

### US-01 — Catálogo de Receitas e Navegação SPA
> **História:** Como usuário, quero visualizar minhas receitas em cartões organizados e navegar entre catálogo, detalhes e cadastro sem recarregar a página.

- **Critérios de Aceite:**
  - [x] Exibir título, rendimento base, duração total e classificação (`Rápida`, `Moderada` ou `Demorada`) em cada cartão.
  - [x] Navegar para `#/receitas/:id/visao-geral` ao clicar em uma receita e permitir alternar entre as abas `Visão Geral`, `Ingredientes` e `Modo de Preparo (6 Etapas)`.
  - [x] Exibir página amigável de fallback quando uma rota inválida for acessada.

---

### US-02 — Escalonamento Proporcional de Ingredientes
> **História:** Como cozinheiro, quero informar quantas porções desejo preparar para que as quantidades dos ingredientes sejam ajustadas automaticamente.

- **Critérios de Aceite:**
  - [x] Permitir ajuste por botões (`−` / `+`) ou digitação direta no campo numérico.
  - [x] Aceitar apenas números inteiros entre `1` e `200`; exibir mensagem clara de validação e preservar o valor anterior em caso de entrada inválida.
  - [x] Atualizar o fator de escala (`Ex: 2.00x`) e arredondar quantidades para até duas casas decimais.

---

### US-03 — Cronograma de 6 Etapas e Indicadores de Gargalo
> **História:** Como usuário, quero inspecionar a duração de cada uma das 6 etapas e identificar rapidamente quais ultrapassam 15 minutos.

- **Critérios de Aceite:**
  - [x] Destacar visualmente em âmbar as etapas com duração estritamente maior que `15 minutos` e exibir barra proporcional ao tempo total.
  - [x] Calcular e exibir os 4 indicadores: Tempo Total, Média por Etapa, Etapas > 15 min e Classificação.

---

### US-04 — Cadastro Valido e Persistência Local
> **História:** Como usuário, quero cadastrar minhas próprias receitas e encontrá-las salvas mesmo após fechar o navegador ou reiniciar o container.

- **Critérios de Aceite:**
  - [x] Validar preenchimento obrigatório de título, rendimento base, cuidados especiais, formato dos ingredientes (`quantidade unidade nome`) e tempo mínimo de `1 minuto` em cada uma das 6 etapas.
  - [x] Persistir o registro via camada `HttpClient` (`POST /api/receitas`) respaldada por `localStorage`.
  - [x] Permitir excluir receitas individualmente ou restaurar as receitas iniciais padrão.

---

### US-05 — Busca Reativa e Filtro por Tempo de Preparo
> **História:** Como usuário, quero pesquisar por nome de receita ou ingrediente enquanto digito, sem que respostas antigas sobrescrevam minha busca atual.

- **Critérios de Aceite:**
  - [x] Aplicar `debounceTime` e `switchMap` para cancelar requisições anteriores pendentes durante a digitação rápida.
  - [x] Combinar filtro de texto com filtro de classificação (`Todas`, `Rápida`, `Moderada`, `Demorada`).
  - [x] Exibir estado vazio acessível com botão de limpeza rápida quando nenhum item corresponder ao filtro.

---

### US-06 — Planejamento Consolidado do Cardápio
> **História:** Como planejador de refeições, quero marcar receitas com "+ Planejar" para acompanhar o total de porções e o tempo acumulado de preparo.

- **Critérios de Aceite:**
  - [x] Calcular automaticamente via estado derivado (`computed`) a quantidade de receitas selecionadas, o total de porções e a soma dos minutos.
  - [x] Persistir automaticamente a seleção via `effect` no `localStorage` e oferecer botão para limpar o planejamento.

---

### US-07 — Modo Escuro, Checklist de Bancada e Acessibilidade
> **História:** Como usuário, quero alternar entre tema claro e escuro, marcar ingredientes já separados e operar toda a interface pelo teclado.

- **Critérios de Aceite:**
  - [x] Alternar classe `.dark` no documento raiz e salvar preferência do usuário.
  - [x] Permitir marcar/desmarcar ingredientes com atualização do contador de itens prontos.
  - [x] Garantir foco visível (`focus-visible`), `aria-label` em controles iconográficos/de ação e regiões `aria-live="polite"` para mensagens de status.