# Briefing do Projeto Final — ChefIA

**Produto:** ChefIA — Organizador Inteligente de Receitas e Planejamento Culinário  
**Equipe:** Daniel Augusto Silva de Góes & Maria da Guia Ferreira da Silva (TSI — 2º Período)  
**Repositório:** `https://github.com/Goesdani/SitedeReceitas`

---

## 1. Problema Identificado

Na rotina doméstica, em pequenos empreendimentos gastronômicos e em atividades acadêmicas de nutrição e culinária, receitas tradicionais costumam ser registradas como textos estáticos sem estrutura padronizada. Isso gera três problemas recorrentes:

1. **Erro no redimensionamento de quantidades:** Ao adaptar uma receita de 8 porções para 3 ou 15 porções, cálculos manuais geram desperdício de insumos ou desbalanceamento de proporções.
2. **Imprevisibilidade de tempo e gargalos operacionais:** Sem a divisão clara do preparo em etapas cronometradas, o cozinheiro não identifica antecipadamente fases críticas (como tempo de forno, descanso ou redução) que ultrapassam o limite operacional de 15 minutos.
3. **Falta de visão consolidada do cardápio:** Ao planejar múltiplas preparações para o mesmo dia ou evento, não há cálculo automático do rendimento total nem do tempo acumulado necessário na cozinha.

---

## 2. Usuários e Personas

| Perfil de Usuário | Contexto de Uso | Necessidade Principal |
| :--- | :--- | :--- |
| **Cozinheiro(a) Doméstico(a) / Estudante** | Preparo de refeições diárias em celular ou notebook na bancada da cozinha. | Ajustar porções rapidamente, marcar ingredientes separados (*mise en place*) e visualizar tempos claros. |
| **Planejador(a) de Cardápios / Pequeno Produtor** | Organização de encomendas ou refeições semanais com múltiplas receitas. | Combinar receitas no cardápio, somar o tempo acumulado de produção e cadastrar novas fichas técnicas padronizadas. |
| **Avaliador(a) / Docente Técnico** | Inspeção da arquitetura front-end, tipagem estrita, acessibilidade e testes automatizados. | Executar o projeto via Docker, verificar cobertura de testes (`npm test`) e auditar decisões técnicas. |

---

## 3. Proposta de Solução e Escopo do MVP

O **ChefIA** é uma aplicação web SPA (*Single Page Application*) responsiva desenvolvida em **TypeScript estrito** e **Tailwind CSS**, que organiza cada receita em **6 etapas sequenciais** e oferece:

- **Catálogo Interativo com Busca Reativa:** Filtragem por faixa de duração (`Rápida ≤ 45 min`, `Moderada 46–75 min`, `Demorada > 75 min`) e pesquisa instantânea por título ou ingrediente com cancelamento de requisições obsoletas.
- **Escalonamento Proporcional em Tempo Real:** Recálculo automático da quantidade de cada ingrediente para qualquer rendimento entre 1 e 200 porções, preservando a receita original.
- **Análise de Gargalos e Indicadores (KPIs):** Cálculo automático de tempo total, média por etapa, contagem de etapas acima de 15 minutos e classificação temporal.
- **Planejamento de Cardápio:** Seleção rápida de múltiplas receitas para somar porções totais e minutos acumulados, com persistência automática no navegador (`localStorage`).
- **Acessibilidade e Conforto Visual:** Alternância entre **Modo Claro** e **Modo Escuro**, navegação integral por teclado (`focus-visible`), feedback por regiões `aria-live` e tratamento explícito de estados vazio, carregamento e erro.

---

## 4. Restrições Técnicas e Critérios de Qualidade

- **Ambiente Reprodutível:** Execução isolada em container Docker (`node:20-alpine`) na porta `3000`.
- **Segurança de Tipos:** Compilação TypeScript com `strict: true`, `noImplicitAny: true` e zero erros em `npm run check`.
- **Qualidade Verificável:** Suíte de testes automatizados (`npm test`) cobrindo regras de serviço, estado derivado, componentes, mocks e atributos de acessibilidade.