// ==========================================================================
// COMPONENTE FILHO: IngredienteItem
// Conceitos: Template acessível com suporte a variantes dark e foco visível
// ==========================================================================

export interface IngredienteItemInput {
    indice: number;
    quantidade: number;
    unidade: string;
    nome: string;
    observacao?: string;
    concluido: boolean;
}

export interface IngredienteToggleDetail {
    indice: number;
    concluido: boolean;
}

export function criarIngredienteItem(dados: IngredienteItemInput): HTMLLIElement {
    const li = document.createElement("li");

    const label = document.createElement("label");
    label.className =
        "flex items-center gap-3 text-sm text-stone-700 dark:text-stone-200 bg-white dark:bg-stone-900 hover:bg-stone-50 dark:hover:bg-stone-800/80 px-3.5 py-2.5 rounded-xl border border-stone-200/80 dark:border-stone-800 cursor-pointer transition-colors select-none";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = dados.concluido;
    checkbox.className =
        "ingrediente-check w-4 h-4 rounded border-stone-300 dark:border-stone-600 text-amber-600 focus:ring-amber-500 cursor-pointer";

    checkbox.addEventListener("change", () => {
        li.dispatchEvent(
            new CustomEvent<IngredienteToggleDetail>("chefia:alternar-ingrediente", {
                bubbles: true,
                detail: {
                    indice: dados.indice,
                    concluido: checkbox.checked
                }
            })
        );
    });

    const textoSpan = document.createElement("span");
    textoSpan.className = "transition-colors";

    const obsTexto = dados.observacao ? ` (${dados.observacao})` : "";
    textoSpan.textContent = `${dados.quantidade} ${dados.unidade} de ${dados.nome}${obsTexto}`;

    label.appendChild(checkbox);
    label.appendChild(textoSpan);
    li.appendChild(label);

    return li;
}