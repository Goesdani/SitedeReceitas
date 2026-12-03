# Guia de Defesa Técnica e Arguição Final — ChefIA

**Disciplina:** Desenvolvimento Front-End (TSI — 2º Período — 60h)  
**Dupla:** Daniel Augusto Silva de Góes & Maria da Guia Ferreira da Silva  
**Repositório:** `https://github.com/Goesdani/SitedeReceitas`

---

## 1. Divisão de Fala da Dupla (5 Minutos)

1. **Parte 1 — Problema, Produto e Experiência do Usuário (~2 min):**
   - Apresentar o problema real resolvido pelo **ChefIA**: evitar desperdício no redimensionamento de porções, identificar gargalos acima de 15 minutos nas 6 etapas e consolidar o tempo total de um cardápio.
   - Demonstrar ao vivo no navegador (`http://localhost:3000`):
     - **Planejamento do Cardápio:** marcar `+ Planejar` e mostrar o painel recalculando receitas, porções e minutos acumulados.
     - **Busca e Filtros:** digitar termo de busca e alternar faixas de tempo, incluindo recuperação do **estado vazio**.
     - **Detalhes e Escalonamento:** alterar porções (`8` → `16`), marcar ingredientes no checklist (*mise en place*), alternar abas (`Visão Geral`, `Ingredientes`, `Modo de Preparo`) e destacar etapa > 15 min.
     - **Cadastro Validado e Tema Escuro:** tentar enviar formulário incompleto (mostrando validação), cadastrar uma receita válida e alternar **Modo Escuro / Modo Claro** em largura desktop e mobile.

2. **Parte 2 — Arquitetura, Código Comentado e Qualidade (~3 min):**
   - Abrir no VS Code e explicar o papel de cada camada:
     - **`src/contracts/receitas.contracts.ts`:** contratos tipados (`ReceitaDTO`, `CriarReceitaPayload`, `StatusRequisicao`).
     - **`src/core/injector.ts`:** injeção de dependência Singleton via `InjectionToken` e `inject()`.
     - **`src/core/signals.ts` e `src/services/ReceitasService.ts`:** estado atômico (`signal`), atualização imutável (`.update()`), estado derivado (`computed`) e persistência automática (`effect`).
     - **`src/core/rx.ts`:** fluxo assíncrono de busca com `debounceTime`, `distinctUntilChanged`, `switchMap` (cancelamento de buscas antigas) e `catchError`.
     - **`src/core/router.ts`:** roteamento SPA com parâmetro dinâmico `:id`, sub-rotas e fallback `**`.
   - Rodar no terminal integrado a evidência final:
     - `docker compose exec app npm run verify` (comprovando `0` erros de tipagem, `10/10` testes aprovados e build minificado concluído).

---

## 2. Perguntas Frequentes da Banca e Respostas Objetivas

### P1. Onde fica a regra de negócio e por que não colocá-la direto nos eventos do DOM?
> Toda regra de domínio (cálculo de tempo total, classificação `Rápida`/`Moderada`/`Demorada`, escalonamento proporcional de ingredientes e soma do cardápio) está isolada no Singleton `ReceitasService`. Isso evita duplicação de lógica e permite testar todas as regras no terminal (`npm test`) sem depender do navegador.

### P2. Como os componentes filhos se comunicam com o restante da aplicação?
> Seguimos fluxo unidirecional: o orquestrador (`src/script.ts`) envia dados tipados para baixo (`BibliotecaItemInput`, `IngredienteItemInput`, `EtapaItemInput`), e os componentes filhos notificam ações para cima via `CustomEvent` (`chefia:alternar-cardapio`, `chefia:remover-receita`, `chefia:alternar-ingrediente`).

### P3. Qual a diferença prática entre `RxJS` e `Signals` no projeto?
> Usamos **RxJS** (`Subject` + `debounceTime` + `switchMap` + `catchError`) para eventos assíncronos ao longo do tempo — especificamente a busca digitada pelo usuário, cancelando requisições obsoletas. Já os **Signals** (`signal`, `computed`, `update`, `effect`) gerenciam o estado síncrono da interface e os cálculos derivados imediatos (como porções escaladas e resumo do cardápio).

### P4. Como vocês garantiram acessibilidade e tratamento de estados alternativos?
> Todos os botões possuem `type="button"` explícito e `aria-label` descritivo (validados automaticamente em `src/tests/componentes.test.ts`), anéis de foco visíveis (`focus-visible:ring-2`), regiões de status com `aria-live="polite"`, contraste validado nos modos Claro/Escuro e telas dedicadas para **estado vazio**, **carregamento**, **erro HTTP** e **rota 404**.

---

## 3. Respostas das Questões de Fixação (Encontro 38)

1. **Demonstração:** Apresentação prática e guiada do fluxo principal do produto em funcionamento, comprovando que os requisitos do briefing e do backlog foram entregues sem falhas visuais ou de console.
2. **Decisões técnicas:** Justificativa arquitetural das escolhas adotadas (TypeScript estrito, Singleton via `inject()`, Signals derivados, `switchMap` e Tailwind CSS com tokens), explicando o problema que cada escolha resolve na manutenção.
3. **Evidências:** Provas objetivas e reproduzíveis da qualidade da entrega — execução via Docker na porta `3000`, saída limpa de `npm run check`, aprovação `10/10` em `npm test` e histórico de commits incrementais.
4. **Rubrica:** Critérios objetivos de avaliação que verificam funcionamento, organização de código, testes, acessibilidade e documentação, permitindo auditar se todos os requisitos mínimos foram atingidos.
5. **Retrospectiva:** Análise crítica do ciclo de desenvolvimento registrando o que funcionou bem, os desafios técnicos superados (como mocks leves no Node e cancelamento de buscas concorrentes) e as melhorias futuras planejadas.