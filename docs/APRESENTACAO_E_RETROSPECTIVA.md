# Apresentação, Evidências e Retrospectiva — ChefIA

**Disciplina:** Desenvolvimento Front-End (TSI — 2º Período)  
**Dupla:** Daniel Augusto Silva de Góes & Maria da Guia Ferreira da Silva  
**Repositório Oficial:** `https://github.com/Goesdani/SitedeReceitas`

---

## 1. Roteiro de Demonstração ao Vivo (5 Blocos)

### Bloco 1 — Problema e Público (`docs/BRIEFING.md` e `docs/BACKLOG.md`)
- **Dor resolvida:** Receitas em texto corrido dificultam o redimensionamento proporcional de ingredientes, escondem etapas críticas que ultrapassam 15 minutos e não somam o tempo acumulado ao planejar várias preparações.
- **Público:** Cozinheiros domésticos, estudantes e pequenos produtores gastronômicos que precisam de previsibilidade e organização na bancada.

### Bloco 2 — Fluxo Principal e Experiência do Usuário (`http://localhost:3000`)
1. **Planejamento do Cardápio (`#/receitas`):** Clicar em **"+ Planejar"** nos cartões e mostrar o painel superior recalculando automaticamente receitas selecionadas, rendimento total em porções e tempo acumulado.
2. **Busca Reativa e Filtro:** Digitar no campo de busca (ex: `"frango"`) e alternar o seletor de duração (`Rápida`, `Moderada`, `Demorada`), demonstrando também o **estado vazio** com recuperação imediata.
3. **Escalonamento e Rotas Filhas (`#/receitas/1/visao-geral`):** Alterar o número de porções (`8` → `16`), mostrar o fator `2.00x` recalculando os ingredientes, marcar itens no checklist (*mise en place*), alternar as abas (`Visão Geral`, `Ingredientes`, `Modo de Preparo`) e destacar a etapa de `35 min` em âmbar (`> 15 min`).
4. **Cadastro Validado (`#/nova-receita`):** Demonstrar validação de campos obrigatórios e persistência local ao salvar uma nova receita com 6 etapas.
5. **Tema Escuro e Responsividade (`#/escopo`):** Alternar entre **Modo Claro** e **Modo Escuro**, inspecionar o catálogo visual de componentes base e redimensionar a janela para largura mobile (`< 640px`).

### Bloco 3 — Arquitetura e Decisões Técnicas (Código no VS Code)
- **Contratos e Modelo de Dados (`src/contracts/receitas.contracts.ts`):** Interfaces `ReceitaDTO`, `CriarReceitaPayload` e `StatusRequisicao` garantindo tipagem estrita ponta a ponta.
- **Injeção de Dependência (`src/core/injector.ts`):** Registro de provedores Singleton via `InjectionToken` e `inject()`.
- **Estado Reativo com Signals (`src/core/signals.ts` e `src/services/ReceitasService.ts`):** Uso intencional de `signal`, `update`, `computed` (`receitasFiltradas`, `metricasAtiva`, `resumoCardapio`) e `effect` (persistência automática no `localStorage` e sincronização do DOM).
- **Streams Assíncronos (`src/core/rx.ts`):** `Subject` + `debounceTime(300)` + `distinctUntilChanged` + `switchMap` (cancelamento de buscas obsoletas) + `catchError`.
- **Roteamento SPA (`src/core/router.ts`):** Rotas estáticas, parâmetro dinâmico `:id`, sub-rotas (`visao-geral`, `ingredientes`, `etapas`) e rota curinga `**` (404).

### Bloco 4 — Evidências de Qualidade, Testes e Acessibilidade
- **Tipagem Estrita (`npm run check`):** Compilação `tsc --noEmit` com `strict: true` e **0 erros**.
- **Suíte Automatizada (`npm test`):** **10/10 testes aprovados** em 2 suítes (`src/tests/receitas.service.test.ts` e `src/tests/componentes.test.ts`), cobrindo regras de cálculo, escalonamento, estado derivado, erro HTTP 503 simulado, emissão de `CustomEvent` e atributos de acessibilidade (`aria-label`, `type="button"`).
- **Acessibilidade:** Navegação completa por teclado (`focus-visible:ring-2`), regiões dinâmicas `aria-live="polite"` e contraste validado nos modos Claro e Escuro.

---

## 2. Autoavaliação pela Rubrica de Entrega

| Critério da Rubrica | Evidência no Repositório | Status |
| :--- | :--- | :---: |
| **Execução reproduzível** | `Dockerfile`, `docker-compose.yml` e instruções detalhadas no `README.md`. | Atendido |
| **Arquitetura e modularização** | Separação clara entre `contracts/`, `core/`, `services/`, `components/` e `tests/`. | Atendido |
| **Reatividade e roteamento** | Signals (`signal`, `computed`, `effect`, `update`), RxJS (`switchMap`) e `AppRouter` com sub-rotas. | Atendido |
| **Estilização e responsividade** | Tailwind CSS v3 com design tokens (`--chef-*`), `@layer components`, breakpoints mobile/desktop e `.dark`. | Atendido |
| **Testes e acessibilidade** | `npm run verify` executando checagem de tipos, 10 testes automatizados e build minificado sem erros. | Atendido |
| **Documentação e histórico** | 7 documentos técnicos em `docs/` + commits incrementais na branch `main`. | Atendido |

---

## 3. Retrospectiva Técnica

### O que funcionou bem
- **Centralização do domínio no `ReceitasService`:** Facilitou tanto a manutenção da interface quanto a escrita de testes unitários sem acoplamento com o HTML.
- **Signals + Computed:** Eliminou chamadas manuais de recálculo espalhadas pelos eventos de clique, garantindo que indicadores e planejamento do cardápio estejam sempre sincronizados.
- **Ambiente Docker padronizado:** Garantiu que compilação Tailwind, TypeScript e testes Node 20 rodassem de forma idêntica independente da máquina.

### Desafios Superados
- **Isolamento de testes sem navegador pesado:** Criação de mocks leves (`src/tests/helpers/dom-mock.ts`) para `localStorage`, `CustomEvent` e `classList`, permitindo rodar toda a suíte em poucos segundos via `node --test`.
- **Cancelamento de buscas concorrentes:** Adoção do operador `switchMap` para descartar respostas atrasadas quando o usuário digita rapidamente.

### Limitações Atuais e Próximos Passos
- **Persistência atual em `localStorage`:** Como evolução futura, o `HttpClient` já está preparado com contratos REST (`ApiResponse<T>`) para conectar diretamente a uma API backend com PostgreSQL.
- **Lista de compras consolidada:** Gerar automaticamente a lista unificada de ingredientes somados de todas as receitas marcadas no **Planejamento do Cardápio**.