// ==========================================================================
// SUÍTE DE TESTES: ReceitasService (Regras, Signals Derivados e API Mockada)
// ==========================================================================

import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { instalarAmbienteDomMock } from "./helpers/dom-mock.js";

// Inicializa mocks de localStorage e window antes de carregar os módulos
const { storage } = instalarAmbienteDomMock();

import { registrarProviders, inject } from "../core/injector.js";
import { HttpClient, HTTP_CLIENT_TOKEN } from "../core/httpClient.js";
import { ReceitasService, RECEITAS_SERVICE_TOKEN } from "../services/ReceitasService.js";

registrarProviders([
    {
        token: HTTP_CLIENT_TOKEN,
        useFactory: () => HttpClient.obterInstancia()
    },
    {
        token: RECEITAS_SERVICE_TOKEN,
        useFactory: () => ReceitasService.obterInstancia()
    }
]);

const service = inject(RECEITAS_SERVICE_TOKEN);

describe("ReceitasService — Regras de Domínio e Estado Reativo", () => {
    beforeEach(async () => {
        storage.clear();
        service.limparCardapio();
        await service.restaurarPadrao();
    });

    it("deve calcular corretamente o tempo total, média e classificação das receitas padrão", () => {
        const ativa = service.receitaAtiva();
        assert.ok(ativa, "Deve haver uma receita ativa após restaurar padrão");

        const metricas = service.metricasAtiva();
        assert.ok(metricas, "Métricas derivadas devem estar disponíveis");
        assert.equal(metricas.tempoTotal, 78);
        assert.equal(metricas.classificacao, "Demorada");
        assert.equal(metricas.qtdAcimaLimite, 1);
    });

    it("deve escalar proporcionalmente os ingredientes ao alterar o número de porções", () => {
        // Receita 1 (Bolo de Chocolate) tem base de 8 porções e 2 xícaras de farinha
        const resultado = service.alterarPorcoes(16);
        assert.equal(resultado.ok, true);

        const metricas = service.metricasAtiva();
        assert.equal(metricas?.fatorEscala, "2.00");
        assert.equal(metricas?.ingredientesEscalados[0].quantidade, 4);
    });

    it("deve rejeitar valores inválidos de porções mantendo o estado anterior protegido", () => {
        const resZero = service.alterarPorcoes(0);
        assert.equal(resZero.ok, false);
        assert.equal(service.porcoesDesejadas(), 8);

        const resAcimaLimite = service.alterarPorcoes(250);
        assert.equal(resAcimaLimite.ok, false);
        assert.equal(service.porcoesDesejadas(), 8);
    });

    it("deve atualizar o estado derivado resumoCardapio ao planejar e remover receitas", () => {
        assert.equal(service.resumoCardapio().quantidadeReceitas, 0);

        service.alternarReceitaNoCardapio(1); // 8 porções, 78 min
        service.alternarReceitaNoCardapio(3); // 2 porções, 44 min

        const resumo = service.resumoCardapio();
        assert.equal(resumo.quantidadeReceitas, 2);
        assert.equal(resumo.totalPorcoes, 10);
        assert.equal(resumo.tempoTotalMinutos, 122);

        // Remover receita 1 do cardápio
        service.alternarReceitaNoCardapio(1);
        assert.equal(service.resumoCardapio().quantidadeReceitas, 1);
        assert.equal(service.resumoCardapio().totalPorcoes, 2);
    });

    it("deve cadastrar nova receita via POST e validar erro de formato de ingredientes", async () => {
        const invalido = await service.adicionarReceitaViaApi(
            "Suco Verde",
            2,
            "Servir gelado",
            "formato_errado_sem_unidade",
            [2, 2, 2, 2, 2, 2]
        );
        assert.equal(invalido.ok, false);

        const valido = await service.adicionarReceitaViaApi(
            "Omelete Simples",
            2,
            "Usar fogo baixo",
            "3 unidades ovos, 1 pitada sal",
            [3, 2, 4, 3, 2, 1]
        );
        assert.equal(valido.ok, true);
        assert.equal(service.receitas().length, 4);
        assert.equal(service.receitaAtiva()?.titulo, "Omelete Simples");
    });

    it("deve capturar erro HTTP simulado sem quebrar o serviço", async () => {
        service.simularProximoErroHttp();
        const resposta = await service.carregarReceitasApi();

        assert.equal(resposta.ok, false);
        assert.ok(service.erroHttp()?.includes("503"));
    });
});