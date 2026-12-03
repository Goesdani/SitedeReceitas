// ==========================================================================
// SUÍTE DE TESTES: Componentes Filhos (Comportamento, Eventos e Acessibilidade)
// ==========================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { instalarAmbienteDomMock, MockElement } from "./helpers/dom-mock.js";

instalarAmbienteDomMock();

import {
    criarBibliotecaItem,
    ReceitaEventoDetail
} from "../components/BibliotecaItem.js";
import {
    criarIngredienteItem,
    IngredienteToggleDetail
} from "../components/IngredienteItem.js";
import { criarEtapaItem } from "../components/EtapaItem.js";

describe("Componentes Filhos — Interação, Outputs e Acessibilidade", () => {
    it("BibliotecaItem deve emitir o identificador correto ao solicitar exclusão (Output)", () => {
        const card = criarBibliotecaItem({
            id: 42,
            titulo: "Torta de Limão",
            porcoesBase: 8,
            tempoTotal: 55,
            classificacao: "Moderada",
            ativa: false,
            noCardapio: false
        }) as unknown as MockElement;

        let idRecebido: number | null = null;
        card.addEventListener("chefia:remover-receita", (event: unknown) => {
            const custom = event as CustomEvent<ReceitaEventoDetail>;
            idRecebido = custom.detail.id;
        });

        const botoes = card.querySelectorAll("button");
        const btnExcluir = botoes.find((b) => b.textContent === "Excluir");
        if (!btnExcluir) {
            throw new Error("Botão Excluir deve existir no componente");
        }

        btnExcluir.click();
        assert.equal(idRecebido, 42);
    });

    it("BibliotecaItem deve atender requisitos de acessibilidade nos botões e links", () => {
        const card = criarBibliotecaItem({
            id: 7,
            titulo: "Risoto de Cogumelos",
            porcoesBase: 4,
            tempoTotal: 40,
            classificacao: "Rápida",
            ativa: true,
            noCardapio: true
        }) as unknown as MockElement;

        const botoes = card.querySelectorAll("button");
        assert.equal(botoes.length, 2);

        for (const btn of botoes) {
            assert.equal(btn.type, "button", "Botões devem ter type='button' explícito");
        }

        const btnExcluir = botoes.find((b) => b.textContent === "Excluir");
        assert.equal(
            btnExcluir?.getAttribute("aria-label"),
            "Excluir receita Risoto de Cogumelos"
        );
    });

    it("IngredienteItem deve emitir índice e estado marcado ao alterar checkbox", () => {
        const item = criarIngredienteItem({
            indice: 3,
            quantidade: 250,
            unidade: "g",
            nome: "chocolate meio amargo",
            concluido: false
        }) as unknown as MockElement;

        let detalheRecebido: IngredienteToggleDetail | null = null;
        item.addEventListener("chefia:alternar-ingrediente", (event: unknown) => {
            detalheRecebido = (event as CustomEvent<IngredienteToggleDetail>).detail;
        });

        const inputs = item.querySelectorAll("input");
        assert.equal(inputs.length, 1);
        assert.equal(inputs[0].type, "checkbox");

        // Simula o usuário marcando o checkbox
        inputs[0].checked = true;
        inputs[0].dispatchEvent({ type: "change" });

        assert.deepEqual(detalheRecebido, { indice: 3, concluido: true });
    });

    it("EtapaItem deve destacar visualmente etapas acima do limite de 15 minutos", () => {
        const etapaLonga = criarEtapaItem({
            numero: 5,
            nome: "Assamento no forno",
            tempo: 35,
            tempoTotalReceita: 70,
            limiteMinutos: 15
        }) as unknown as MockElement;

        assert.ok(
            etapaLonga.className.includes("border-amber-300"),
            "Etapas acima de 15 min devem receber destaque âmbar"
        );
    });
});