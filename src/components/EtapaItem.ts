// ==========================================================================
// COMPONENTE FILHO: EtapaItem
// Conceitos: Input tipado (Componente de exibição pura sem estado interno)
// ==========================================================================

export interface EtapaItemInput {
    numero: number;
    nome: string;
    tempo: number;
    tempoTotalReceita: number;
    limiteMinutos: number;
}

export function criarEtapaItem(dados: EtapaItemInput): HTMLLIElement {
    const excedeuLimite = dados.tempo > dados.limiteMinutos;
    const percentualTempo =
        dados.tempoTotalReceita > 0
            ? Math.round((dados.tempo / dados.tempoTotalReceita) * 100)
            : 0;

    const li = document.createElement("li");
    li.className = excedeuLimite
        ? "p-3.5 rounded-xl border border-amber-300 bg-amber-50/60 space-y-2.5 transition-all"
        : "p-3.5 rounded-xl border border-stone-200/90 bg-white space-y-2.5 transition-all";

    const linhaSuperior = document.createElement("div");
    linhaSuperior.className = "flex items-center justify-between gap-3";

    const blocoEsquerdo = document.createElement("div");
    blocoEsquerdo.className = "flex items-center gap-3";

    const badgeNumero = document.createElement("span");
    badgeNumero.className = `w-6 h-6 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
        excedeuLimite ? "bg-amber-600 text-white" : "bg-stone-900 text-white"
    }`;
    badgeNumero.textContent = String(dados.numero);

    const nomeEtapa = document.createElement("span");
    nomeEtapa.className = "text-sm text-stone-800 font-semibold";
    nomeEtapa.textContent = dados.nome;

    blocoEsquerdo.appendChild(badgeNumero);
    blocoEsquerdo.appendChild(nomeEtapa);

    const badgeTempo = document.createElement("span");
    badgeTempo.className = `font-mono text-xs font-bold px-2.5 py-1 rounded-md shrink-0 ${
        excedeuLimite ? "bg-amber-200/80 text-amber-950" : "bg-stone-100 text-stone-700"
    }`;
    badgeTempo.textContent = `${dados.tempo} min`;

    linhaSuperior.appendChild(blocoEsquerdo);
    linhaSuperior.appendChild(badgeTempo);

    const trilhoBarra = document.createElement("div");
    trilhoBarra.className = "w-full h-1.5 bg-stone-200/70 rounded-full overflow-hidden";

    const preenchimentoBarra = document.createElement("div");
    preenchimentoBarra.className = `h-full rounded-full ${
        excedeuLimite ? "bg-amber-500" : "bg-stone-700"
    }`;
    preenchimentoBarra.style.width = `${percentualTempo}%`;

    trilhoBarra.appendChild(preenchimentoBarra);
    li.appendChild(linhaSuperior);
    li.appendChild(trilhoBarra);

    return li;
}