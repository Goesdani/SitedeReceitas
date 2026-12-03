// ==========================================================================
// COMPONENTE FILHO: BibliotecaItem
// Conceitos: Templates estilizados com Tailwind, Variantes (dark/hover/focus) e Consistência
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
        ? "p-4 rounded-xl border-2 border-amber-500 bg-amber-50/40 dark:bg-amber-950/20 flex flex-col justify-between gap-3 transition-all"
        : "p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-stone-300 dark:hover:border-stone-700 flex flex-col justify-between gap-3 transition-all";

    const linkDetalhe = document.createElement("a");
    linkDetalhe.href = `#/receitas/${dados.id}/visao-geral`;
    linkDetalhe.setAttribute("data-router-link", `receitas/${dados.id}/visao-geral`);
    linkDetalhe.className =
        "text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg p-1 cursor-pointer block";

    const linhaTopo = document.createElement("div");
    linhaTopo.className = "flex items-start justify-between gap-2 mb-1";

    const tituloEl = document.createElement("span");
    tituloEl.className = "text-sm font-bold text-stone-900 dark:text-stone-100 leading-snug";
    tituloEl.textContent = dados.titulo;

    const badgeTempo = document.createElement("span");
    badgeTempo.className =
        "font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 shrink-0";
    badgeTempo.textContent = `${dados.tempoTotal} min`;

    linhaTopo.appendChild(tituloEl);
    linhaTopo.appendChild(badgeTempo);

    const subtituloEl = document.createElement("p");
    subtituloEl.className = "text-xs text-stone-500 dark:text-stone-400";
    subtituloEl.textContent = `${dados.porcoesBase} porções • ${dados.classificacao}`;

    linkDetalhe.appendChild(linhaTopo);
    linkDetalhe.appendChild(subtituloEl);

    const barraAcoes = document.createElement("div");
    barraAcoes.className = "flex items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-stone-800";

    const btnCardapio = document.createElement("button");
    btnCardapio.type = "button";
    btnCardapio.className = dados.noCardapio
        ? "px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-colors cursor-pointer"
        : "px-2.5 py-1 rounded-lg text-xs font-semibold bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-amber-100 dark:hover:bg-amber-950/50 hover:text-amber-900 dark:hover:text-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 transition-colors cursor-pointer";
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
        "px-2.5 py-1 rounded-lg text-xs font-semibold text-stone-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-colors cursor-pointer";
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