# Design System e Base Visual — ChefIA

**Entrega:** Acompanhamento do Projeto Final I (Tokens, Tema Tailwind, Componentes Base e Estados)  
**Autores:** Daniel Augusto Silva de Góes & Maria da Guia Ferreira da Silva

## 1. Design Tokens (`src/input.css` & `tailwind.config.js`)

Os tokens semânticos garantem consistência visual entre os modos Claro e Escuro sem duplicar códigos hexadecimais pelos componentes:

- `--chef-bg-canvas`: Fundo principal da aplicação (`#faf9f6` claro / `#0c0a09` escuro), mapeado para `bg-chef-canvas`.
- `--chef-bg-surface`: Superfície de cartões e painéis (`#ffffff` claro / `#1c1917` escuro), mapeado para `bg-chef-surface`.
- `--chef-border`: Bordas sutis de separação (`#e7e5e4` claro / `#292524` escuro), mapeado para `border-chef-border`.
- `--chef-accent`: Cor de destaque gastronômico (`#d97706` claro / `#f59e0b` escuro), mapeado para `text-chef-accent`.

## 2. Componentes Base (`src/components/DesignSystemBase.ts`)

1. **`criarBadgeStatus`:** Padroniza etiquetas de tempo, porções e classificação nas variantes `neutro`, `sucesso`, `aviso` e `perigo`.
2. **`criarBotaoAcao`:** Padroniza botões com suporte nativo a estados `hover`, `focus-visible`, `disabled` e `aria-label`.
3. **`criarPainelEstado`:** Padroniza a representação visual dos estados `carregando`, `vazio` e `erro`.

## 3. Como Validar

- Execute `docker compose up --build` e acesse `http://localhost:3000/#/escopo` para inspecionar o catálogo visual nos modos Claro e Escuro.
- Execute `docker compose exec app npm test` para validar a integridade dos componentes e testes.