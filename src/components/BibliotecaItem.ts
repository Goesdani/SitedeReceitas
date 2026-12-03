// ==========================================================================
// COMPONENTE FILHO: BibliotecaItem
// Conceitos: Input tipado, RouterLink parametrizado e Output via CustomEvent
// ==========================================================================

export type ClassificacaoReceita = "Rápida" | "Moderada" | "Demorada";

export interface BibliotecaItemInput {
    readonly id: number;
    titulo: string;
    porcoesBase: number;
    tempoTotal: number;
    classificacao: ClassificacaoReceita;
    ativa: boolean;
    noCardapio: boolean;
}

export interface ReceitaEventoDetail {
    id: number;
}

export function criarBibliotecaItem(dados: BibliotecaItemInput): HTMLLIElement {
    const li = document.createElement("li");
    li.className = dados.ativa
        ? "p-4 rounded-xl border-2 border-amber-500 bg-amber-50/40 flex flex-col justify-between gap-3 transition-all"
        : "p-4 rounded-xl border border-stone-200 bg-white hover:border-stone-300 flex flex-col justify-between gap-3 transition-all";

    // Link principal para abrir os detalhes da receita
    const linkDetalhe = document.createElement("a");
    linkDetalhe.href = `#/receitas/${dados.id}/visao-geral`;
    linkDetalhe.setAttribute("data-router-link", `receitas/${dados.id}/visao-geral`);
    linkDetalhe.className =
        "text-left focus:outline-none focus:ring-2 focus:ring-amber-500 rounded-lg p-1 cursor-pointer block";

    const linhaTopo = document.createElement("div");
    linhaTopo.className = "flex items-start justify-between gap-2 mb-1";

    const tituloEl = document.createElement("span");
    tituloEl.className = "text-sm font-bold text-stone-900 leading-snug";
    tituloEl.textContent = dados.titulo;

    const badgeTempo = document.createElement("span");
    badgeTempo.className = "font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-stone-100 text-stone-700 shrink-0";
    badgeTempo.textContent = `${dados.tempoTotal} min`;

    linhaTopo.appendChild(tituloEl);
    linhaTopo.appendChild(badgeTempo);

    const subtituloEl = document.createElement("p");
    subtituloEl.className = "text-xs text-stone-500";
    subtituloEl.textContent = `${dados.porcoesBase} porções • ${dados.classificacao}`;

    linkDetalhe.appendChild(linhaTopo);
    linkDetalhe.appendChild(subtituloEl);

    // Barra inferior de ações do cartão (Adicionar ao Cardápio + Excluir)
    const barraAcoes = document.createElement("div");
    barraAcoes.className = "flex items-center justify-between gap-2 pt-2 border-t border-stone-100";

    const btnCardapio = document.createElement("button");
    btnCardapio.type = "button";
    btnCardapio.className = dados.noCardapio
        ? "px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-100 text-emerald-800 hover:bg-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors cursor-pointer"
        : "px-2.5 py-1 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-amber-100 hover:text-amber-900 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-colors cursor-pointer";
    btnCardapio.textContent = dados.noCardapio ? "✓ No Cardápio" : "+ Planejar";

    btnCardapio.addEventListener("click", () => {
        li.dispatchEvent(
            new CustomEvent<ReceitaEventoDetail>("chefia:alternar-cardapio", {
                bubbles: true,
                detail: { id: dados.id }
            })
        );
    });

    const btnRemover = document.createElement("button");
    btnRemover.type = "button";
    btnRemover.className =
        "px-2.5 py-1 rounded-lg text-xs font-semibold text-stone-400 hover:text-rose-700 hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-colors cursor-pointer";
    btnRemover.setAttribute("aria-label", `Excluir receita ${dados.titulo}`);
    btnRemover.textContent = "Excluir";

    btnRemover.addEventListener("click", () => {
        li.dispatchEvent(
            new CustomEvent<ReceitaEventoDetail>("chefia:remover-receita", {
                bubbles: true,
                detail: { id: dados.id }
            })
        );
    });

    barraAcoes.appendChild(btnCardapio);
    barraAcoes.appendChild(btnRemover);

    li.appendChild(linkDetalhe);
    li.appendChild(barraAcoes);
    return li;
}