# Guia de Integração, Deploy e Apresentação — ChefIA

**Entrega:** Acompanhamento do Projeto Final II (Contratos, Serviços, API, Loading, Erro e Deploy)  
**Autores:** Daniel Augusto Silva de Góes & Maria da Guia Ferreira da Silva

## 1. Contratos e Fluxo de Estados da API

Os contratos de entrada e saída estão centralizados em `src/contracts/receitas.contracts.ts`:

- `ReceitaDTO`, `IngredienteDTO` e `EtapaDTO`: definem o formato imutável das entidades trafegadas entre `HttpClient` e `ReceitasService`.
- `CriarReceitaPayload`: garante que nenhuma receita seja enviada via `POST` sem título, rendimento válido, cuidados e as 6 etapas obrigatórias.
- `StatusRequisicao` (`"ocioso" | "carregando" | "sucesso" | "erro"`): controla de forma previsível o banner de carregamento (`estado-loading`), o bloqueio temporário de botões durante o envio e o alerta de erro (`estado-erro-http`) com botão de recuperação (`Tentar Novamente`).

## 2. Pipeline Único de Verificação e Build

Antes de publicar ou apresentar o projeto, execute o pipeline completo no container:

    docker compose exec app npm run verify

Esse comando executa sequencialmente:
1. `npm run check`: validação estrita de tipos (`tsc --noEmit`).
2. `npm test`: suíte automatizada de testes unitários, mocks, componentes e acessibilidade.
3. `npm run build`: geração dos bundles finais (`src/output.css` minificado + JavaScript ES2022 em `dist/`).

## 3. Deploy Estático ou via Container Docker

- **Via Docker (Ambiente Padronizado):** `docker compose up --build -d` expõe a aplicação pronta na porta `3000`.
- **Hospedagem Estática (GitHub Pages / Vercel / Netlify):** Como os bundles `src/output.css` e `dist/` são compilados previamente, basta servir a raiz do repositório com redirecionamento para `src/index.html`.