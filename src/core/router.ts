// ==========================================================================
// NÚCLEO DE ROTEAMENTO SPA (Routes, RouterLink, Parâmetros, Rotas Filhas e Fallback)
// ==========================================================================

export type RotaViewId =
    | "lista"
    | "escopo"
    | "detalhe"
    | "nova"
    | "nao-encontrada";

export type SubRotaDetalhe = "visao-geral" | "ingredientes" | "etapas";

export interface RouteConfig {
    path: string;
    view: RotaViewId;
    tituloPagina: string;
    children?: {
        path: SubRotaDetalhe;
        tituloAba: string;
    }[];
}

export interface RouteMatch {
    config: RouteConfig;
    params: Record<string, string>;
    subRota: SubRotaDetalhe;
    caminhoCompleto: string;
}

// Tabela declarativa de rotas da aplicação (equivalente ao array Routes do Angular)
export const APP_ROUTES: RouteConfig[] = [
    { path: "", view: "lista", tituloPagina: "Biblioteca de Receitas" },
    { path: "receitas", view: "lista", tituloPagina: "Biblioteca de Receitas" },
    { path: "escopo", view: "escopo", tituloPagina: "Escopo & Regras de Negócio" },
    { path: "nova-receita", view: "nova", tituloPagina: "Cadastrar Nova Receita" },
    {
        path: "receitas/:id",
        view: "detalhe",
        tituloPagina: "Detalhes da Receita",
        // Rotas filhas aninhadas dentro do contexto de uma receita específica
        children: [
            { path: "visao-geral", tituloAba: "Visão Geral" },
            { path: "ingredientes", tituloAba: "Mise en Place" },
            { path: "etapas", tituloAba: "6 Etapas & Métricas" }
        ]
    },
    // Rota curinga (Fallback) para qualquer caminho inexistente
    { path: "**", view: "nao-encontrada", tituloPagina: "Página Não Encontrada" }
];

export class AppRouter {
    private readonly routes: RouteConfig[];
    private aoMudarRota: ((match: RouteMatch) => void) | null = null;

    constructor(routes: RouteConfig[]) {
        this.routes = routes;
    }

    // Inicia a escuta de mudanças na hash da URL e intercepta cliques em RouterLinks
    public iniciar(callback: (match: RouteMatch) => void): void {
        this.aoMudarRota = callback;

        window.addEventListener("hashchange", () => {
            this.resolverAtual();
        });

        // Intercepta cliques em qualquer elemento com atributo data-router-link
        document.addEventListener("click", (event: MouseEvent) => {
            const alvo = event.target as HTMLElement | null;
            const link = alvo?.closest<HTMLElement>("[data-router-link]");
            if (!link) return;

            event.preventDefault();
            const destino = link.getAttribute("data-router-link") ?? "";
            this.navegar(destino);
        });

        this.resolverAtual();
    }

    // Navega programaticamente para uma rota sem recarregar a página
    public navegar(caminho: string): void {
        const limpo = caminho.replace(/^#\/?/, "").replace(/^\/+/, "");
        window.location.hash = `#/${limpo}`;
    }

    // Analisa a URL atual, extrai parâmetros (:id), valida rotas filhas ou aciona Fallback
    public resolverAtual(): void {
        const hashBruto = window.location.hash.replace(/^#\/?/, "").replace(/\/+$/, "");
        const segmentos = hashBruto === "" ? [] : hashBruto.split("/");

        // 1. Verifica rotas estáticas simples ("", "receitas", "escopo", "nova-receita")
        if (segmentos.length === 0) {
            const rotaRaiz = this.routes.find((r) => r.path === "")!;
            this.emitir({ config: rotaRaiz, params: {}, subRota: "visao-geral", caminhoCompleto: "" });
            return;
        }

        if (segmentos.length === 1) {
            const rotaSimples = this.routes.find((r) => r.path === segmentos[0]);
            if (rotaSimples) {
                this.emitir({
                    config: rotaSimples,
                    params: {},
                    subRota: "visao-geral",
                    caminhoCompleto: segmentos[0]
                });
                return;
            }
        }

        // 2. Verifica rota parametrizada "receitas/:id" e suas rotas filhas
        if (segmentos[0] === "receitas" && segmentos.length >= 2 && segmentos.length <= 3) {
            const rotaDetalhe = this.routes.find((r) => r.path === "receitas/:id")!;
            const idParam = segmentos[1];
            const filhaSolicitada = (segmentos[2] ?? "visao-geral") as SubRotaDetalhe;

            const subRotaValida = rotaDetalhe.children?.some((c) => c.path === filhaSolicitada);
            if (subRotaValida) {
                this.emitir({
                    config: rotaDetalhe,
                    params: { id: idParam },
                    subRota: filhaSolicitada,
                    caminhoCompleto: hashBruto
                });
                return;
            }
        }

        // 3. Fallback: nenhuma rota correspondeu -> ativa rota "**"
        const rotaFallback = this.routes.find((r) => r.path === "**")!;
        this.emitir({
            config: rotaFallback,
            params: {},
            subRota: "visao-geral",
            caminhoCompleto: hashBruto
        });
    }

    private emitir(match: RouteMatch): void {
        this.atualizarLinksAtivos(match.caminhoCompleto);
        if (this.aoMudarRota) {
            this.aoMudarRota(match);
        }
    }

    // Marca visualmente e com aria-current="page" os RouterLinks correspondentes à rota ativa
    private atualizarLinksAtivos(caminhoAtual: string): void {
        const links = document.querySelectorAll<HTMLElement>("[data-router-link]");
        links.forEach((link) => {
            const destino = (link.getAttribute("data-router-link") ?? "").replace(/^\/+/, "");
            const ativo =
                destino === caminhoAtual ||
                (destino === "receitas" && caminhoAtual === "") ||
                (destino !== "" && destino !== "receitas" && caminhoAtual.startsWith(destino));

            if (ativo) {
                link.setAttribute("aria-current", "page");
                link.classList.add("bg-stone-900", "text-white");
            } else {
                link.removeAttribute("aria-current");
                link.classList.remove("bg-stone-900", "text-white");
            }
        });
    }
}