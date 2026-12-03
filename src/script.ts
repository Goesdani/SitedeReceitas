// ==========================================================================
// ORQUESTRADOR PRINCIPAL: Design System Tailwind + Signals + Roteamento SPA
// ==========================================================================

import { registrarProviders, inject } from "./core/injector.js";
import { HttpClient, HTTP_CLIENT_TOKEN } from "./core/httpClient.js";
import { signal, effect } from "./core/signals.js";
import { APP_ROUTES, AppRouter, RouteMatch, SubRotaDetalhe } from "./core/router.js";

import {
    ReceitasService,
    RECEITAS_SERVICE_TOKEN,
    LIMITE_ETAPA_MINUTOS,
    FiltroClassificacao
} from "./services/ReceitasService.js";
import {
    criarBibliotecaItem,
    ClassificacaoReceita,
    ReceitaEventoDetail
} from "./components/BibliotecaItem.js";
import {
    criarIngredienteItem,
    IngredienteToggleDetail
} from "./components/IngredienteItem.js";
import { criarEtapaItem } from "./components/EtapaItem.js";
import {
    criarBadgeStatus,
    criarBotaoAcao,
    criarPainelEstado
} from "./components/DesignSystemBase.js";

// ==========================================================================
// 1. PROVIDERS E INJEÇÃO DE DEPENDÊNCIA
// ==========================================================================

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

const receitasService = inject(RECEITAS_SERVICE_TOKEN);
const router = new AppRouter(APP_ROUTES);

type TipoFeedback = "sucesso" | "erro" | "aviso";

// Signal dedicado à variante visual do tema (Claro / Escuro)
const TEMA_STORAGE_KEY = "chefia_tema_escuro_v1";
const modoEscuro = signal<boolean>(localStorage.getItem(TEMA_STORAGE_KEY) === "true");

// ==========================================================================
// 2. UTILITÁRIOS DE DOM E FEEDBACK
// ==========================================================================

function obterElemento<T extends HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) {
        throw new Error(`Elemento obrigatório não encontrado no DOM: #${id}`);
    }
    return el as T;
}

function exibirFeedback(mensagem: string, tipo: TipoFeedback): void {
    const box = obterElemento<HTMLDivElement>("mensagem-feedback");
    box.textContent = mensagem;
    box.className = "rounded-xl px-4 py-3 text-sm font-medium border transition-all";

    if (tipo === "erro") {
        box.classList.add(
            "bg-rose-50", "dark:bg-rose-950/60",
            "border-rose-300", "dark:border-rose-800",
            "text-rose-800", "dark:text-rose-200"
        );
    } else if (tipo === "aviso") {
        box.classList.add(
            "bg-amber-50", "dark:bg-amber-950/60",
            "border-amber-300", "dark:border-amber-800",
            "text-amber-900", "dark:text-amber-200"
        );
    } else {
        box.classList.add(
            "bg-emerald-50", "dark:bg-emerald-950/60",
            "border-emerald-300", "dark:border-emerald-800",
            "text-emerald-800", "dark:text-emerald-200"
        );
    }
}

function ocultarFeedback(): void {
    const box = obterElemento<HTMLDivElement>("mensagem-feedback");
    box.className = "hidden";
    box.textContent = "";
}

function aplicarEstiloClassificacao(
    elemento: HTMLElement,
    classificacao: ClassificacaoReceita,
    classesBase: string
): void {
    elemento.className = classesBase;
    if (classificacao === "Rápida") {
        elemento.classList.add("bg-emerald-100", "dark:bg-emerald-950/80", "text-emerald-800", "dark:text-emerald-300");
    } else if (classificacao === "Moderada") {
        elemento.classList.add("bg-amber-100", "dark:bg-amber-950/80", "text-amber-800", "dark:text-amber-300");
    } else {
        elemento.classList.add("bg-rose-100", "dark:bg-rose-950/80", "text-rose-800", "dark:text-rose-300");
    }
}

// ==========================================================================
// 3. RENDERIZAÇÃO REATIVA DIRIGIDA POR SIGNALS E COMPUTED
// ==========================================================================

function renderizarBiblioteca(): void {
    const listaEl = obterElemento<HTMLUListElement>("lista-biblioteca");
    const estadoVazioEl = obterElemento<HTMLDivElement>("estado-vazio-biblioteca");
    const contadorEl = obterElemento<HTMLSpanElement>("contador-biblioteca");
    const filtroSelect = obterElemento<HTMLSelectElement>("filtro-classificacao");

    const receitasVisiveis = receitasService.receitasFiltradas();
    const ativa = receitasService.receitaAtiva();
    const idsNoCardapio = receitasService.cardapioIds();

    filtroSelect.value = receitasService.filtroAtual();
    listaEl.innerHTML = "";
    contadorEl.textContent = `${receitasVisiveis.length} ${receitasVisiveis.length === 1 ? "receita" : "receitas"}`;

    if (receitasVisiveis.length === 0 && !receitasService.carregando()) {
        listaEl.classList.add("hidden");
        estadoVazioEl.classList.remove("hidden");
        return;
    }

    listaEl.classList.remove("hidden");
    estadoVazioEl.classList.add("hidden");

    for (const receita of receitasVisiveis) {
        const tempoTotal = receitasService.calcularTempoTotal(receita.etapas);
        const classificacao = receitasService.classificarReceita(tempoTotal);

        const cardFilho = criarBibliotecaItem({
            id: receita.id,
            titulo: receita.titulo,
            porcoesBase: receita.porcoesBase,
            tempoTotal,
            classificacao,
            ativa: ativa?.id === receita.id,
            noCardapio: idsNoCardapio.includes(receita.id)
        });
        listaEl.appendChild(cardFilho);
    }
}

function aplicarSubRotaDetalhe(idReceita: number, subRota: SubRotaDetalhe): void {
    const tabs: { id: string; rota: SubRotaDetalhe }[] = [
        { id: "tab-visao-geral", rota: "visao-geral" },
        { id: "tab-ingredientes", rota: "ingredientes" },
        { id: "tab-etapas", rota: "etapas" }
    ];

    for (const tab of tabs) {
        const el = obterElemento<HTMLAnchorElement>(tab.id);
        const destino = `receitas/${idReceita}/${tab.rota}`;
        el.href = `#/${destino}`;
        el.setAttribute("data-router-link", destino);

        if (tab.rota === subRota) {
            el.classList.add("bg-white", "dark:bg-stone-900", "text-amber-700", "dark:text-amber-400");
            el.classList.remove("text-stone-500", "dark:text-stone-400", "hover:text-stone-900");
        } else {
            el.classList.remove("bg-white", "dark:bg-stone-900", "text-amber-700", "dark:text-amber-400");
            el.classList.add("text-stone-500", "dark:text-stone-400", "hover:text-stone-900");
        }
    }

    const subIngredientes = obterElemento<HTMLDivElement>("subview-ingredientes");
    const subEtapas = obterElemento<HTMLDivElement>("subview-etapas");

    if (subRota === "ingredientes") {
        subIngredientes.classList.remove("hidden", "lg:col-span-5");
        subIngredientes.classList.add("lg:col-span-12");
        subEtapas.classList.add("hidden");
    } else if (subRota === "etapas") {
        subEtapas.classList.remove("hidden", "lg:col-span-7");
        subEtapas.classList.add("lg:col-span-12");
        subIngredientes.classList.add("hidden");
    } else {
        subIngredientes.classList.remove("hidden", "lg:col-span-12");
        subIngredientes.classList.add("lg:col-span-5");
        subEtapas.classList.remove("hidden", "lg:col-span-12");
        subEtapas.classList.add("lg:col-span-7");
    }
}

function renderizarDetalheReceita(idParam: string, subRota: SubRotaDetalhe): void {
    const idNumerico = Number(idParam);
    const boxNaoEncontrado = obterElemento<HTMLDivElement>("detalhe-nao-encontrado");
    const boxValido = obterElemento<HTMLDivElement>("detalhe-conteudo-valido");

    const existe = !Number.isNaN(idNumerico) && receitasService.selecionarReceitaPorPreservacao(idNumerico);
    const receitaAtual = receitasService.receitaAtiva();
    const metricas = receitasService.metricasAtiva();

    if (!existe || !receitaAtual || !metricas) {
        boxNaoEncontrado.classList.remove("hidden");
        boxValido.classList.add("hidden");
        return;
    }

    boxNaoEncontrado.classList.add("hidden");
    boxValido.classList.remove("hidden");
    aplicarSubRotaDetalhe(receitaAtual.id, subRota);

    const porcoesAtuais = receitasService.porcoesDesejadas();
    const concluidos = receitasService.ingredientesConcluidos();

    obterElemento<HTMLInputElement>("input-porcoes").value = String(porcoesAtuais);
    obterElemento<HTMLHeadingElement>("receita-titulo").textContent = receitaAtual.titulo;
    obterElemento<HTMLSpanElement>("receita-rendimento").textContent =
        `Rendimento: ${porcoesAtuais} porções (base: ${receitaAtual.porcoesBase})`;
    obterElemento<HTMLSpanElement>("badge-fator-escala").textContent = `Escala: ${metricas.fatorEscala}x`;
    obterElemento<HTMLSpanElement>("header-tempo-total").textContent = `${metricas.tempoTotal} min`;
    obterElemento<HTMLParagraphElement>("receita-cuidados").textContent =
        `Ponto de atenção: ${receitaAtual.cuidados}`;

    const listaIngredientesEl = obterElemento<HTMLUListElement>("lista-ingredientes");
    listaIngredientesEl.innerHTML = "";
    obterElemento<HTMLSpanElement>("contador-ingredientes").textContent =
        `${concluidos.length}/${metricas.ingredientesEscalados.length} prontos`;

    metricas.ingredientesEscalados.forEach((item, indice) => {
        const itemFilho = criarIngredienteItem({
            indice,
            quantidade: item.quantidade,
            unidade: item.unidade,
            nome: item.nome,
            observacao: item.observacao,
            concluido: concluidos.includes(indice)
        });
        listaIngredientesEl.appendChild(itemFilho);
    });

    const listaEtapasEl = obterElemento<HTMLOListElement>("lista-etapas");
    listaEtapasEl.innerHTML = "";
    receitaAtual.etapas.forEach((etapa, indice) => {
        const etapaFilha = criarEtapaItem({
            numero: indice + 1,
            nome: etapa.nome,
            tempo: etapa.tempo,
            tempoTotalReceita: metricas.tempoTotal,
            limiteMinutos: LIMITE_ETAPA_MINUTOS
        });
        listaEtapasEl.appendChild(etapaFilha);
    });

    obterElemento<HTMLSpanElement>("res-total").textContent = `${metricas.tempoTotal} min`;
    obterElemento<HTMLSpanElement>("res-media").textContent = `${metricas.mediaEtapas.toFixed(1)} min`;
    obterElemento<HTMLSpanElement>("res-ultrapassam").textContent =
        `${metricas.qtdAcimaLimite} / ${receitaAtual.etapas.length}`;

    const badgeHeader = obterElemento<HTMLSpanElement>("badge-classificacao");
    const badgeKpi = obterElemento<HTMLSpanElement>("res-classificacao");
    badgeHeader.textContent = metricas.classificacao;
    badgeKpi.textContent = metricas.classificacao;

    aplicarEstiloClassificacao(
        badgeHeader,
        metricas.classificacao,
        "px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider"
    );
    aplicarEstiloClassificacao(
        badgeKpi,
        metricas.classificacao,
        "text-lg font-bold px-3.5 py-1 rounded-lg inline-block"
    );
}

// Renderiza o catálogo vivo de componentes base e estados visuais na aba Como Funciona
function renderizarCatalogoComponentes(): void {
    const container = obterElemento<HTMLDivElement>("catalogo-componentes-base");
    container.innerHTML = "";

    // Bloco 1: Etiquetas e Botões Base (DesignSystemBase.ts)
    const cardControles = document.createElement("div");
    cardControles.className =
        "p-4 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-950/60 space-y-4";

    const tituloControles = document.createElement("p");
    tituloControles.className = "text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400";
    tituloControles.textContent = "Etiquetas de Duração e Ações";

    const linhaBadges = document.createElement("div");
    linhaBadges.className = "flex flex-wrap gap-2";
    linhaBadges.appendChild(criarBadgeStatus({ texto: "Rápida • 30 min", variante: "sucesso" }));
    linhaBadges.appendChild(criarBadgeStatus({ texto: "Moderada • 60 min", variante: "aviso" }));
    linhaBadges.appendChild(criarBadgeStatus({ texto: "Demorada • 90 min", variante: "perigo" }));
    linhaBadges.appendChild(criarBadgeStatus({ texto: "8 porções", variante: "neutro" }));

    const linhaBotoes = document.createElement("div");
    linhaBotoes.className = "flex flex-wrap gap-2 pt-1";
    linhaBotoes.appendChild(criarBotaoAcao({ texto: "Ação Principal", variante: "primario" }));
    linhaBotoes.appendChild(criarBotaoAcao({ texto: "Ação Secundária", variante: "secundario" }));
    linhaBotoes.appendChild(criarBotaoAcao({ texto: "Indisponível", variante: "primario", desabilitado: true }));

    cardControles.appendChild(tituloControles);
    cardControles.appendChild(linhaBadges);
    cardControles.appendChild(linhaBotoes);

    // Bloco 2: Estados Alternativos da Interface
    const cardEstados = document.createElement("div");
    cardEstados.className = "space-y-2.5";
    cardEstados.appendChild(
        criarPainelEstado({
            tipo: "carregando",
            titulo: "Estado de Sincronização",
            descricao: "Feedback visual exibido enquanto os dados são carregados."
        })
    );
    cardEstados.appendChild(
        criarPainelEstado({
            tipo: "vazio",
            titulo: "Estado de Lista Vazia",
            descricao: "Orientação clara com atalho para restaurar ou cadastrar receitas."
        })
    );
    cardEstados.appendChild(
        criarPainelEstado({
            tipo: "erro",
            titulo: "Estado de Alerta",
            descricao: "Aviso acessível quando uma entrada inválida ou falha ocorre."
        })
    );

    container.appendChild(cardControles);
    container.appendChild(cardEstados);
}

let matchAtual: RouteMatch | null = null;

function renderizarRota(match: RouteMatch): void {
    matchAtual = match;

    const views: Record<string, HTMLElement> = {
        lista: obterElemento("view-lista"),
        detalhe: obterElemento("view-detalhe"),
        nova: obterElemento("view-nova"),
        escopo: obterElemento("view-escopo"),
        "nao-encontrada": obterElemento("view-nao-encontrada")
    };

    Object.values(views).forEach((section) => section.classList.add("hidden"));
    views[match.config.view].classList.remove("hidden");

    obterElemento("titulo-rota-atual").textContent = match.config.tituloPagina;
    obterElemento("breadcrumb-rota").textContent = match.caminhoCompleto || "receitas";

    if (match.config.view === "lista") {
        renderizarBiblioteca();
    } else if (match.config.view === "detalhe") {
        renderizarDetalheReceita(match.params.id ?? "", match.subRota);
    } else if (match.config.view === "escopo") {
        renderizarCatalogoComponentes();
    } else if (match.config.view === "nao-encontrada") {
        obterElemento("rota-invalida-texto").textContent = `#/${match.caminhoCompleto}`;
    }
}

// ==========================================================================
// 4. EFFECTS REATIVOS (Tema Tailwind + Estado dos Componentes)
// ==========================================================================

function registrarEffectsInterface(): void {
    // Effect 0: Sincroniza a classe .dark no <html> e salva preferência do tema
    effect(() => {
        const escuro = modoEscuro();
        const btnTema = obterElemento<HTMLButtonElement>("btn-alternar-tema");
        document.documentElement.classList.toggle("dark", escuro);
        localStorage.setItem(TEMA_STORAGE_KEY, String(escuro));
        btnTema.setAttribute("aria-pressed", String(escuro));
        btnTema.textContent = escuro ? "Modo Claro" : "Modo Escuro";
    });

    // Effect 1: Sincroniza estados de loading e erro
    effect(() => {
        const loadingBox = obterElemento<HTMLDivElement>("estado-loading");
        const erroBox = obterElemento<HTMLDivElement>("estado-erro-http");
        const textoErro = obterElemento<HTMLParagraphElement>("texto-erro-http");
        const btnPost = obterElemento<HTMLButtonElement>("btn-submit-post");

        const emCarregamento = receitasService.carregando();
        const erroAtual = receitasService.erroHttp();

        if (emCarregamento) {
            loadingBox.classList.remove("hidden");
            btnPost.disabled = true;
        } else {
            loadingBox.classList.add("hidden");
            btnPost.disabled = false;
        }

        if (erroAtual) {
            erroBox.classList.remove("hidden");
            textoErro.textContent = erroAtual;
        } else {
            erroBox.classList.add("hidden");
        }
    });

    // Effect 2: Atualiza o painel de Planejamento do Cardápio
    effect(() => {
        const resumo = receitasService.resumoCardapio();
        obterElemento("cardapio-qtd-receitas").textContent = String(resumo.quantidadeReceitas);
        obterElemento("cardapio-total-porcoes").textContent = `${resumo.totalPorcoes} porções`;
        obterElemento("cardapio-tempo-total").textContent = `${resumo.tempoTotalMinutos} min`;
    });

    // Effect 3: Re-renderiza a biblioteca quando filtros ou planejamento mudarem
    effect(() => {
        receitasService.receitasFiltradas();
        receitasService.cardapioIds();
        if (matchAtual?.config.view === "lista") {
            renderizarBiblioteca();
        }
    });

    // Effect 4: Re-renderiza o detalhe quando porções ou checklist mudarem
    effect(() => {
        receitasService.metricasAtiva();
        receitasService.ingredientesConcluidos();
        if (matchAtual?.config.view === "detalhe") {
            renderizarDetalheReceita(matchAtual.params.id ?? "", matchAtual.subRota);
        }
    });
}

// ==========================================================================
// 5. EVENTOS DA APLICAÇÃO
// ==========================================================================

async function sincronizarLista(): Promise<void> {
    ocultarFeedback();
    const resultado = await receitasService.carregarReceitasApi();
    if (resultado.ok) {
        exibirFeedback(resultado.mensagem, "sucesso");
    }
}

function inicializarEventos(): void {
    const listaBiblioteca = obterElemento<HTMLUListElement>("lista-biblioteca");
    const listaIngredientes = obterElemento<HTMLUListElement>("lista-ingredientes");
    const inputBusca = obterElemento<HTMLInputElement>("input-busca-reativa");
    const filtroSelect = obterElemento<HTMLSelectElement>("filtro-classificacao");
    const inputPorcoes = obterElemento<HTMLInputElement>("input-porcoes");
    const btnDiminuir = obterElemento<HTMLButtonElement>("btn-diminuir-porcoes");
    const btnAumentar = obterElemento<HTMLButtonElement>("btn-aumentar-porcoes");
    const btnRestaurar = obterElemento<HTMLButtonElement>("btn-restaurar-padrao");
    const btnRestaurarVazio = obterElemento<HTMLButtonElement>("btn-restaurar-vazio");
    const btnLimparBusca = obterElemento<HTMLButtonElement>("btn-limpar-busca");
    const btnLimparCardapio = obterElemento<HTMLButtonElement>("btn-limpar-cardapio");
    const btnSincronizarGet = obterElemento<HTMLButtonElement>("btn-sincronizar-get");
    const btnTentarNovamente = obterElemento<HTMLButtonElement>("btn-tentar-novamente");
    const btnAlternarTema = obterElemento<HTMLButtonElement>("btn-alternar-tema");
    const formNovaReceita = obterElemento<HTMLFormElement>("form-nova-receita");

    btnAlternarTema.addEventListener("click", () => {
        modoEscuro.update((atual) => !atual);
    });

    receitasService.resultadosBusca$.subscribe((resultado) => {
        receitasService.finalizarCarregamentoReativo();

        if (resultado.erro) {
            exibirFeedback("Não foi possível concluir a busca. Tente novamente.", "aviso");
        } else if (resultado.termo) {
            exibirFeedback(
                `Encontramos ${resultado.itens.length} receita(s) para "${resultado.termo}".`,
                "sucesso"
            );
        } else {
            ocultarFeedback();
        }
    });

    inputBusca.addEventListener("input", () => {
        receitasService.emitirTermoBusca(inputBusca.value);
    });

    btnLimparBusca.addEventListener("click", () => {
        inputBusca.value = "";
        receitasService.emitirTermoBusca("");
    });

    btnLimparCardapio.addEventListener("click", () => {
        receitasService.limparCardapio();
        exibirFeedback("Planejamento do cardápio limpo.", "aviso");
    });

    btnSincronizarGet.addEventListener("click", () => {
        void sincronizarLista();
    });

    btnTentarNovamente.addEventListener("click", () => {
        void sincronizarLista();
    });

    filtroSelect.addEventListener("change", () => {
        receitasService.definirFiltro(filtroSelect.value as FiltroClassificacao);
        ocultarFeedback();
    });

    listaBiblioteca.addEventListener("chefia:alternar-cardapio", (event: Event) => {
        const { id } = (event as CustomEvent<ReceitaEventoDetail>).detail;
        const resultado = receitasService.alternarReceitaNoCardapio(id);
        exibirFeedback(resultado.mensagem, resultado.ok ? "sucesso" : "erro");
    });

    listaBiblioteca.addEventListener("chefia:remover-receita", async (event: Event) => {
        const { id } = (event as CustomEvent<ReceitaEventoDetail>).detail;
        const resultado = await receitasService.removerReceita(id);
        exibirFeedback(resultado.mensagem, resultado.ok ? "aviso" : "erro");
    });

    listaIngredientes.addEventListener("chefia:alternar-ingrediente", (event: Event) => {
        const { indice, concluido } = (event as CustomEvent<IngredienteToggleDetail>).detail;
        receitasService.alternarIngrediente(indice, concluido);
    });

    inputPorcoes.addEventListener("change", () => {
        const resultado = receitasService.alterarPorcoes(Number(inputPorcoes.value));
        exibirFeedback(resultado.mensagem, resultado.ok ? "sucesso" : "erro");
    });

    btnDiminuir.addEventListener("click", () => {
        const resultado = receitasService.alterarPorcoes(receitasService.porcoesDesejadas() - 1);
        exibirFeedback(resultado.mensagem, resultado.ok ? "sucesso" : "erro");
    });

    btnAumentar.addEventListener("click", () => {
        const resultado = receitasService.alterarPorcoes(receitasService.porcoesDesejadas() + 1);
        exibirFeedback(resultado.mensagem, resultado.ok ? "sucesso" : "erro");
    });

    const acaoRestaurar = async (): Promise<void> => {
        inputBusca.value = "";
        const resultado = await receitasService.restaurarPadrao();
        router.navegar("receitas");
        exibirFeedback(resultado.mensagem, "sucesso");
    };

    btnRestaurar.addEventListener("click", () => void acaoRestaurar());
    btnRestaurarVazio.addEventListener("click", () => void acaoRestaurar());

    formNovaReceita.addEventListener("submit", async (event: SubmitEvent) => {
        event.preventDefault();

        const titulo = obterElemento<HTMLInputElement>("nova-titulo").value;
        const porcoesBase = Number(obterElemento<HTMLInputElement>("nova-porcoes").value);
        const cuidados = obterElemento<HTMLInputElement>("nova-cuidados").value;
        const ingredientesTexto = obterElemento<HTMLInputElement>("nova-ingredientes").value;

        const temposEtapas: number[] = [];
        for (let i = 1; i <= 6; i++) {
            temposEtapas.push(Number(obterElemento<HTMLInputElement>(`etapa-${i}`).value));
        }

        const resultado = await receitasService.adicionarReceitaViaApi(
            titulo,
            porcoesBase,
            cuidados,
            ingredientesTexto,
            temposEtapas
        );

        if (!resultado.ok) {
            exibirFeedback(resultado.mensagem, "erro");
            return;
        }

        inputBusca.value = "";
        formNovaReceita.reset();
        const novaAtiva = receitasService.receitaAtiva();
        exibirFeedback(resultado.mensagem, "sucesso");

        if (novaAtiva) {
            router.navegar(`receitas/${novaAtiva.id}/visao-geral`);
        } else {
            router.navegar("receitas");
        }
    });
}

// ==========================================================================
// 6. INICIALIZAÇÃO
// ==========================================================================

registrarEffectsInterface();
inicializarEventos();
router.iniciar((match) => {
    renderizarRota(match);
});
void sincronizarLista();