// ==========================================================================
// COMPONENTES BASE DO DESIGN SYSTEM (Tokens, Variantes e Estados)
// Conceitos: Reutilização de primitivas visuais e consistência entre telas
// ==========================================================================
// Renderiza etiqueta padronizada com suporte a variantes semânticas e modo escuro
export function criarBadgeStatus(dados) {
    const span = document.createElement("span");
    const variante = dados.variante ?? "neutro";
    const mapaEstilos = {
        neutro: "chef-badge bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300",
        sucesso: "chef-badge bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300",
        aviso: "chef-badge bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300",
        perigo: "chef-badge bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300"
    };
    span.className = mapaEstilos[variante];
    span.textContent = dados.texto;
    return span;
}
// Renderiza botão padronizado com estados hover, focus-visible e disabled
export function criarBotaoAcao(dados) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.disabled = Boolean(dados.desabilitado);
    btn.textContent = dados.texto;
    if (dados.ariaLabel) {
        btn.setAttribute("aria-label", dados.ariaLabel);
    }
    const variante = dados.variante ?? "secundario";
    const mapaEstilos = {
        primario: "chef-btn-primary px-3.5 py-1.5 text-xs",
        secundario: "chef-btn-secondary px-3 py-1.5 text-xs",
        "perigo-suave": "inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-xs font-semibold text-stone-500 dark:text-stone-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-colors cursor-pointer"
    };
    btn.className = mapaEstilos[variante];
    if (dados.aoClicar) {
        btn.addEventListener("click", dados.aoClicar);
    }
    return btn;
}
// Renderiza cartão de estado alternativo (vazio, carregando ou erro) para o catálogo visual
export function criarPainelEstado(dados) {
    const box = document.createElement("div");
    if (dados.tipo === "carregando") {
        box.className =
            "rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex items-center gap-3";
        const spinner = document.createElement("span");
        spinner.className =
            "w-4 h-4 rounded-full border-2 border-amber-600 border-t-transparent animate-spin shrink-0";
        box.appendChild(spinner);
    }
    else if (dados.tipo === "erro") {
        box.className =
            "rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 p-4 space-y-1";
    }
    else {
        box.className =
            "rounded-xl border border-dashed border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950/60 p-4 space-y-1";
    }
    const conteudo = document.createElement("div");
    const titulo = document.createElement("p");
    titulo.className = "text-xs font-bold text-stone-900 dark:text-stone-100";
    titulo.textContent = dados.titulo;
    const desc = document.createElement("p");
    desc.className = "text-xs text-stone-600 dark:text-stone-400 mt-0.5";
    desc.textContent = dados.descricao;
    conteudo.appendChild(titulo);
    conteudo.appendChild(desc);
    box.appendChild(conteudo);
    return box;
}
