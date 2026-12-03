// ==========================================================================
// SERVIÇO COMPARTILHADO: ReceitasService
// Conceitos: State com Signals (signal, update, computed, effect) + RxJS + HttpClient
// ==========================================================================
import { inject, InjectionToken } from "../core/injector.js";
import { HttpError, HTTP_CLIENT_TOKEN } from "../core/httpClient.js";
import { signal, computed, effect } from "../core/signals.js";
import { Subject, of, map, debounceTime, distinctUntilChanged, switchMap, catchError } from "../core/rx.js";
export const RECEITAS_SERVICE_TOKEN = new InjectionToken("ReceitasService");
export const LIMITE_ETAPA_MINUTOS = 15;
const CARDAPIO_STORAGE_KEY = "chefia_cardapio_ids_v1";
const RECEITAS_PADRAO = [
    {
        id: 1,
        titulo: "Bolo Caseiro de Chocolate",
        porcoesBase: 8,
        cuidados: "Pré-aquecer o forno a 180°C e não abrir antes de 20 min.",
        ingredientes: [
            { quantidade: 2, unidade: "xícaras", nome: "farinha de trigo", observacao: "peneirada" },
            { quantidade: 1, unidade: "xícara", nome: "achocolatado em pó" },
            { quantidade: 1, unidade: "xícara", nome: "açúcar" },
            { quantidade: 1, unidade: "xícara", nome: "leite", observacao: "temperatura ambiente" },
            { quantidade: 0.5, unidade: "xícara", nome: "óleo" },
            { quantidade: 3, unidade: "unidades", nome: "ovos inteiros" },
            { quantidade: 1, unidade: "colher (sopa)", nome: "fermento em pó" }
        ],
        etapas: [
            { nome: "Separação e pesagem dos ingredientes", tempo: 10 },
            { nome: "Batimento dos ingredientes líquidos no liquidificador", tempo: 5 },
            { nome: "Mistura dos ingredientes secos em tigela", tempo: 8 },
            { nome: "Unção e enfarinhamento da forma", tempo: 5 },
            { nome: "Assamento no forno pré-aquecido", tempo: 35 },
            { nome: "Resfriamento e desenforme", tempo: 15 }
        ]
    },
    {
        id: 2,
        titulo: "Panqueca Integral de Frango",
        porcoesBase: 6,
        cuidados: "Utilizar frigideira antiaderente bem aquecida.",
        ingredientes: [
            { quantidade: 1, unidade: "xícara", nome: "farinha integral" },
            { quantidade: 1, unidade: "xícara", nome: "leite desnatado" },
            { quantidade: 1, unidade: "unidade", nome: "ovo" },
            { quantidade: 200, unidade: "g", nome: "frango desfiado", observacao: "já temperado" },
            { quantidade: 1, unidade: "xícara", nome: "molho de tomate" },
            { quantidade: 1, unidade: "pitada", nome: "sal e temperos" }
        ],
        etapas: [
            { nome: "Preparo da massa da panqueca", tempo: 10 },
            { nome: "Descanso da massa", tempo: 10 },
            { nome: "Preparo e cozimento dos discos na frigideira", tempo: 18 },
            { nome: "Recheio dos discos com frango", tempo: 12 },
            { nome: "Montagem em refratário com molho", tempo: 8 },
            { nome: "Gratinado rápido no forno", tempo: 12 }
        ]
    },
    {
        id: 3,
        titulo: "Salada Caesar com Frango Grelhado",
        porcoesBase: 2,
        cuidados: "Higienizar bem as folhas de alface em solução clorada.",
        ingredientes: [
            { quantidade: 1, unidade: "unidade", nome: "pé de alface americana" },
            { quantidade: 1, unidade: "unidade", nome: "peito de frango em filés" },
            { quantidade: 1, unidade: "xícara", nome: "croutons crocantes" },
            { quantidade: 0.5, unidade: "xícara", nome: "queijo parmesão ralado" },
            { quantidade: 4, unidade: "colheres (sopa)", nome: "molho Caesar tradicional" },
            { quantidade: 1, unidade: "fio", nome: "azeite e limão", observacao: "a gosto" }
        ],
        etapas: [
            { nome: "Higienização e secagem da alface", tempo: 12 },
            { nome: "Tempero e preparo do frango", tempo: 8 },
            { nome: "Grelhado dos filés de frango", tempo: 10 },
            { nome: "Corte do frango em tiras", tempo: 4 },
            { nome: "Montagem da base com alface", tempo: 5 },
            { nome: "Adição de croutons, parmesão e molho", tempo: 5 }
        ]
    }
];
export class ReceitasService {
    static instancia = null;
    http = inject(HTTP_CLIENT_TOKEN);
    // ======================================================================
    // SIGNALS DE ESTADO BASE (Fonte única de verdade reativa)
    // ======================================================================
    receitas = signal([]);
    receitaAtivaId = signal(0);
    porcoesDesejadas = signal(1);
    filtroAtual = signal("Todas");
    termoBuscaAtual = signal("");
    ingredientesConcluidos = signal([]);
    cardapioIds = signal(this.carregarCardapioInicial());
    carregando = signal(false);
    erroHttp = signal(null);
    requisicoesCanceladas = signal(0);
    // ======================================================================
    // ESTADOS DERIVADOS (computed): recalculados automaticamente
    // ======================================================================
    // Lista filtrada reativamente por classificação e termo de busca
    receitasFiltradas = computed(() => {
        const lista = this.receitas();
        const filtro = this.filtroAtual();
        const termo = this.termoBuscaAtual();
        return lista.filter((receita) => {
            const bateClassificacao = filtro === "Todas" ||
                this.classificarReceita(this.calcularTempoTotal(receita.etapas)) === filtro;
            if (!bateClassificacao)
                return false;
            if (!termo)
                return true;
            const bateTitulo = receita.titulo.toLowerCase().includes(termo);
            const bateIngrediente = receita.ingredientes.some((ing) => ing.nome.toLowerCase().includes(termo));
            return bateTitulo || bateIngrediente;
        });
    });
    // Receita selecionada no momento derivada do ID ativo
    receitaAtiva = computed(() => {
        const id = this.receitaAtivaId();
        return this.receitas().find((r) => r.id === id);
    });
    // Indicadores e ingredientes escalados derivados automaticamente da receita ativa e porções
    metricasAtiva = computed(() => {
        const receita = this.receitaAtiva();
        if (!receita)
            return null;
        const porcoes = this.porcoesDesejadas();
        const tempoTotal = this.calcularTempoTotal(receita.etapas);
        const mediaEtapas = this.calcularMediaEtapas(receita.etapas, tempoTotal);
        const qtdAcimaLimite = this.contarEtapasAcimaLimite(receita.etapas);
        const classificacao = this.classificarReceita(tempoTotal);
        const fator = porcoes / receita.porcoesBase;
        const ingredientesEscalados = receita.ingredientes.map((item) => ({
            ...item,
            quantidade: Number((item.quantidade * fator).toFixed(2))
        }));
        return {
            tempoTotal,
            mediaEtapas,
            qtdAcimaLimite,
            classificacao,
            fatorEscala: fator.toFixed(2),
            ingredientesEscalados
        };
    });
    // Estado derivado do planejamento do cardápio (Prática guiada do Encontro 30)
    resumoCardapio = computed(() => {
        const ids = this.cardapioIds();
        const todas = this.receitas();
        const selecionadas = todas.filter((r) => ids.includes(r.id));
        return {
            quantidadeReceitas: selecionadas.length,
            totalPorcoes: selecionadas.reduce((soma, r) => soma + r.porcoesBase, 0),
            tempoTotalMinutos: selecionadas.reduce((soma, r) => soma + this.calcularTempoTotal(r.etapas), 0)
        };
    });
    // Stream RxJS para busca com debounce e cancelamento via switchMap
    termoBusca$ = new Subject();
    resultadosBusca$;
    constructor() {
        // Effect: persiste automaticamente no localStorage sempre que cardapioIds mudar
        effect(() => {
            const idsAtuais = this.cardapioIds();
            localStorage.setItem(CARDAPIO_STORAGE_KEY, JSON.stringify(idsAtuais));
        });
        this.resultadosBusca$ = this.termoBusca$.pipe(debounceTime(300), map((termoBruto) => termoBruto.trim().toLowerCase()), distinctUntilChanged(), switchMap((termoNormalizado) => this.buscarNaApiPorTermo(termoNormalizado).pipe(catchError((erro) => {
            const msg = erro instanceof HttpError
                ? erro.message
                : "Não foi possível concluir a busca.";
            this.erroHttp.set(msg);
            return of({
                termo: termoNormalizado,
                itens: [],
                erro: msg
            });
        })), () => {
            // Incrementa usando signal.update() quando uma requisição anterior é cancelada
            this.requisicoesCanceladas.update((total) => total + 1);
        }));
    }
    static obterInstancia() {
        if (!ReceitasService.instancia) {
            ReceitasService.instancia = new ReceitasService();
        }
        return ReceitasService.instancia;
    }
    // --- Ações com update() e set() sobre Signals ---
    alternarReceitaNoCardapio(id) {
        const receita = this.receitas().find((r) => r.id === id);
        if (!receita) {
            return { ok: false, mensagem: "Receita não encontrada." };
        }
        const jaEsta = this.cardapioIds().includes(id);
        // Uso explícito de signal.update() para manter imutabilidade
        this.cardapioIds.update((listaAtual) => jaEsta ? listaAtual.filter((item) => item !== id) : [...listaAtual, id]);
        return {
            ok: true,
            mensagem: jaEsta
                ? `"${receita.titulo}" removida do planejamento do cardápio.`
                : `"${receita.titulo}" adicionada ao planejamento do cardápio.`
        };
    }
    limparCardapio() {
        this.cardapioIds.set([]);
    }
    emitirTermoBusca(termo) {
        this.termoBuscaAtual.set(termo.trim().toLowerCase());
        this.carregando.set(true);
        this.erroHttp.set(null);
        this.termoBusca$.next(termo);
    }
    buscarNaApiPorTermo(termo) {
        return this.http.getObservable("/api/receitas").pipe(map((listaApi) => {
            this.receitas.set(listaApi);
            this.carregando.set(false);
            if (!termo) {
                return { termo, itens: listaApi };
            }
            const filtrados = listaApi.filter((receita) => {
                const bateTitulo = receita.titulo.toLowerCase().includes(termo);
                const bateIngrediente = receita.ingredientes.some((ing) => ing.nome.toLowerCase().includes(termo));
                return bateTitulo || bateIngrediente;
            });
            return { termo, itens: filtrados };
        }));
    }
    finalizarCarregamentoReativo() {
        this.carregando.set(false);
    }
    simularProximoErroHttp() {
        this.http.agendarSimulacaoErro();
    }
    // --- Operações Assíncronas via HttpClient ---
    async carregarReceitasApi() {
        this.carregando.set(true);
        this.erroHttp.set(null);
        try {
            let dados = await this.http.get("/api/receitas");
            if (dados.length === 0 && !localStorage.getItem("chefia_api_inicializada")) {
                dados = await this.http.putColecao("/api/receitas", structuredClone(RECEITAS_PADRAO));
                localStorage.setItem("chefia_api_inicializada", "true");
            }
            this.receitas.set(dados);
            if (dados.length > 0 && !dados.some((r) => r.id === this.receitaAtivaId())) {
                this.selecionarReceita(dados[0].id);
            }
            return {
                ok: true,
                mensagem: `${dados.length} receita(s) sincronizada(s) com sucesso.`
            };
        }
        catch (erro) {
            const msg = erro instanceof HttpError ? erro.message : "Erro ao carregar receitas.";
            this.erroHttp.set(msg);
            return { ok: false, mensagem: msg };
        }
        finally {
            this.carregando.set(false);
        }
    }
    async adicionarReceitaViaApi(titulo, porcoesBase, cuidados, ingredientesTexto, temposEtapas) {
        if (!titulo.trim() || !cuidados.trim()) {
            return { ok: false, mensagem: "Preencha o nome da receita e os cuidados especiais." };
        }
        if (Number.isNaN(porcoesBase) || !Number.isInteger(porcoesBase) || porcoesBase < 1 || porcoesBase > 200) {
            return { ok: false, mensagem: "O rendimento base deve ser um número inteiro entre 1 e 200." };
        }
        const ingredientes = this.parsearIngredientes(ingredientesTexto);
        if (!ingredientes) {
            return {
                ok: false,
                mensagem: "Formato inválido. Use: 'quantidade unidade nome' separados por vírgula (ex: 2 xícaras arroz)."
            };
        }
        if (temposEtapas.length !== 6 || temposEtapas.some((t) => Number.isNaN(t) || t < 1)) {
            return { ok: false, mensagem: "Todas as 6 etapas devem ter duração mínima de 1 minuto." };
        }
        const novaReceita = {
            id: Date.now(),
            titulo: titulo.trim(),
            porcoesBase,
            cuidados: cuidados.trim(),
            ingredientes,
            etapas: temposEtapas.map((tempo, idx) => ({
                nome: `Etapa ${idx + 1} do preparo`,
                tempo
            }))
        };
        this.carregando.set(true);
        this.erroHttp.set(null);
        try {
            const criada = await this.http.post("/api/receitas", novaReceita);
            this.receitas.update((lista) => [...lista, criada]);
            this.filtroAtual.set("Todas");
            this.termoBuscaAtual.set("");
            this.selecionarReceita(criada.id);
            return {
                ok: true,
                mensagem: `Receita "${criada.titulo}" salva na biblioteca com sucesso!`
            };
        }
        catch (erro) {
            const msg = erro instanceof HttpError ? erro.message : "Não foi possível salvar a receita.";
            this.erroHttp.set(msg);
            return { ok: false, mensagem: msg };
        }
        finally {
            this.carregando.set(false);
        }
    }
    async removerReceita(id) {
        const alvo = this.receitas().find((r) => r.id === id);
        if (!alvo) {
            return { ok: false, mensagem: "Receita não encontrada." };
        }
        this.carregando.set(true);
        try {
            const filtrada = this.receitas().filter((r) => r.id !== id);
            await this.http.putColecao("/api/receitas", filtrada);
            this.receitas.set(filtrada);
            this.cardapioIds.update((ids) => ids.filter((item) => item !== id));
            if (this.receitaAtivaId() === id) {
                this.ingredientesConcluidos.set([]);
                const disponiveis = this.receitasFiltradas();
                if (disponiveis.length > 0) {
                    this.selecionarReceita(disponiveis[0].id);
                }
                else if (filtrada.length > 0) {
                    this.filtroAtual.set("Todas");
                    this.selecionarReceita(filtrada[0].id);
                }
                else {
                    this.receitaAtivaId.set(0);
                }
            }
            return { ok: true, mensagem: `Receita "${alvo.titulo}" excluída da biblioteca.` };
        }
        finally {
            this.carregando.set(false);
        }
    }
    async restaurarPadrao() {
        this.carregando.set(true);
        this.erroHttp.set(null);
        try {
            const restauradas = await this.http.putColecao("/api/receitas", structuredClone(RECEITAS_PADRAO));
            this.receitas.set(restauradas);
            this.filtroAtual.set("Todas");
            this.termoBuscaAtual.set("");
            this.selecionarReceita(restauradas[0].id);
            return {
                ok: true,
                mensagem: "Receitas iniciais restauradas com sucesso."
            };
        }
        finally {
            this.carregando.set(false);
        }
    }
    // --- Cálculos e Regras de Domínio ---
    calcularTempoTotal(etapas) {
        return etapas.reduce((acc, etapa) => acc + etapa.tempo, 0);
    }
    calcularMediaEtapas(etapas, tempoTotal) {
        return etapas.length === 0 ? 0 : tempoTotal / etapas.length;
    }
    contarEtapasAcimaLimite(etapas, limite = LIMITE_ETAPA_MINUTOS) {
        return etapas.filter((etapa) => etapa.tempo > limite).length;
    }
    classificarReceita(tempoTotal) {
        if (tempoTotal <= 45)
            return "Rápida";
        if (tempoTotal <= 75)
            return "Moderada";
        return "Demorada";
    }
    // --- Mutações Síncronas ---
    definirFiltro(filtro) {
        this.filtroAtual.set(filtro);
        const filtradas = this.receitasFiltradas();
        if (filtradas.length > 0 && !filtradas.some((r) => r.id === this.receitaAtivaId())) {
            this.selecionarReceita(filtradas[0].id);
        }
    }
    selecionarReceita(id) {
        const encontrada = this.receitas().find((r) => r.id === id);
        if (!encontrada)
            return false;
        this.receitaAtivaId.set(encontrada.id);
        this.porcoesDesejadas.set(encontrada.porcoesBase);
        this.ingredientesConcluidos.set([]);
        return true;
    }
    selecionarReceitaPorPreservacao(id) {
        if (this.receitaAtivaId() === id && this.receitaAtiva()) {
            return true;
        }
        return this.selecionarReceita(id);
    }
    alterarPorcoes(novoValor) {
        if (Number.isNaN(novoValor) || !Number.isInteger(novoValor) || novoValor < 1) {
            return { ok: false, mensagem: "Informe um número inteiro de porções maior ou igual a 1." };
        }
        if (novoValor > 200) {
            return { ok: false, mensagem: "O limite máximo é de 200 porções." };
        }
        this.porcoesDesejadas.set(novoValor);
        return {
            ok: true,
            mensagem: `Quantidades ajustadas para ${novoValor} porções.`
        };
    }
    alternarIngrediente(indice, concluido) {
        this.ingredientesConcluidos.update((atuais) => concluido
            ? Array.from(new Set([...atuais, indice]))
            : atuais.filter((i) => i !== indice));
    }
    carregarCardapioInicial() {
        try {
            const bruto = localStorage.getItem(CARDAPIO_STORAGE_KEY);
            const parsed = bruto ? JSON.parse(bruto) : [];
            return Array.isArray(parsed) ? parsed : [];
        }
        catch {
            return [];
        }
    }
    parsearIngredientes(textoBruto) {
        const partes = textoBruto
            .split(",")
            .map((p) => p.trim())
            .filter((p) => p.length > 0);
        if (partes.length === 0)
            return null;
        const resultado = [];
        for (const parte of partes) {
            const tokens = parte.split(/\s+/);
            if (tokens.length < 3)
                return null;
            const qtd = Number(tokens[0].replace(",", "."));
            if (Number.isNaN(qtd) || qtd <= 0)
                return null;
            resultado.push({
                quantidade: qtd,
                unidade: tokens[1],
                nome: tokens.slice(2).join(" ")
            });
        }
        return resultado;
    }
}
