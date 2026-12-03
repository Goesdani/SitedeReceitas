// ==========================================================================
// SERVIÇO COMPARTILHADO: ReceitasService
// Conceitos: Contratos Tipados + Signals + RxJS + Estados (Loading / Erro)
// ==========================================================================

import { inject, InjectionToken } from "../core/injector.js";
import { HttpClient, HttpError, HTTP_CLIENT_TOKEN } from "../core/httpClient.js";
import { signal, computed, effect } from "../core/signals.js";
import {
    Observable,
    Subject,
    of,
    map,
    debounceTime,
    distinctUntilChanged,
    switchMap,
    catchError
} from "../core/rx.js";
import {
    ReceitaDTO,
    IngredienteDTO,
    EtapaDTO,
    CriarReceitaPayload,
    StatusRequisicao
} from "../contracts/receitas.contracts.js";
import { ClassificacaoReceita } from "../components/BibliotecaItem.js";

// Re-exporta os contratos para manter compatibilidade com os demais módulos
export type Receita = ReceitaDTO;
export type Ingrediente = IngredienteDTO;
export type Etapa = EtapaDTO;

export type FiltroClassificacao = "Todas" | ClassificacaoReceita;

export interface MetricReceitaAtiva {
    tempoTotal: number;
    mediaEtapas: number;
    qtdAcimaLimite: number;
    classificacao: ClassificacaoReceita;
    fatorEscala: string;
    ingredientesEscalados: Ingrediente[];
}

export interface ResumoCardapio {
    quantidadeReceitas: number;
    totalPorcoes: number;
    tempoTotalMinutos: number;
}

export interface ResultadoOperacao {
    ok: boolean;
    mensagem: string;
}

export interface ResultadoBuscaReativa {
    termo: string;
    itens: Receita[];
    erro?: string;
}

export const RECEITAS_SERVICE_TOKEN = new InjectionToken<ReceitasService>("ReceitasService");
export const LIMITE_ETAPA_MINUTOS = 15;
const CARDAPIO_STORAGE_KEY = "chefia_cardapio_ids_v1";

const RECEITAS_PADRAO: Receita[] = [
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
    private static instancia: ReceitasService | null = null;
    private readonly http: HttpClient = inject(HTTP_CLIENT_TOKEN);

    // ======================================================================
    // SIGNALS DE ESTADO BASE E MÁQUINA DE ESTADOS DA API
    // ======================================================================
    public readonly receitas = signal<Receita[]>([]);
    public readonly receitaAtivaId = signal<number>(0);
    public readonly porcoesDesejadas = signal<number>(1);
    public readonly filtroAtual = signal<FiltroClassificacao>("Todas");
    public readonly termoBuscaAtual = signal<string>("");
    public readonly ingredientesConcluidos = signal<number[]>([]);
    public readonly cardapioIds = signal<number[]>(this.carregarCardapioInicial());

    public readonly estadoRequisicao = signal<StatusRequisicao>("ocioso");
    public readonly erroHttp = signal<string | null>(null);
    public readonly requisicoesCanceladas = signal<number>(0);

    // Estado derivado booleano de loading para compatibilidade direta com a UI
    public readonly carregando = computed<boolean>(() => this.estadoRequisicao() === "carregando");

    // ======================================================================
    // ESTADOS DERIVADOS (computed)
    // ======================================================================

    public readonly receitasFiltradas = computed<Receita[]>(() => {
        const lista = this.receitas();
        const filtro = this.filtroAtual();
        const termo = this.termoBuscaAtual();

        return lista.filter((receita) => {
            const bateClassificacao =
                filtro === "Todas" ||
                this.classificarReceita(this.calcularTempoTotal(receita.etapas)) === filtro;

            if (!bateClassificacao) return false;
            if (!termo) return true;

            const bateTitulo = receita.titulo.toLowerCase().includes(termo);
            const bateIngrediente = receita.ingredientes.some((ing) =>
                ing.nome.toLowerCase().includes(termo)
            );
            return bateTitulo || bateIngrediente;
        });
    });

    public readonly receitaAtiva = computed<Receita | undefined>(() => {
        const id = this.receitaAtivaId();
        return this.receitas().find((r) => r.id === id);
    });

    public readonly metricasAtiva = computed<MetricReceitaAtiva | null>(() => {
        const receita = this.receitaAtiva();
        if (!receita) return null;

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

    public readonly resumoCardapio = computed<ResumoCardapio>(() => {
        const ids = this.cardapioIds();
        const todas = this.receitas();
        const selecionadas = todas.filter((r) => ids.includes(r.id));

        return {
            quantidadeReceitas: selecionadas.length,
            totalPorcoes: selecionadas.reduce((soma, r) => soma + r.porcoesBase, 0),
            tempoTotalMinutos: selecionadas.reduce(
                (soma, r) => soma + this.calcularTempoTotal(r.etapas),
                0
            )
        };
    });

    private readonly termoBusca$ = new Subject<string>();
    public readonly resultadosBusca$: Observable<ResultadoBuscaReativa>;

    private constructor() {
        effect(() => {
            const idsAtuais = this.cardapioIds();
            localStorage.setItem(CARDAPIO_STORAGE_KEY, JSON.stringify(idsAtuais));
        });

        this.resultadosBusca$ = this.termoBusca$.pipe(
            debounceTime(300),
            map((termoBruto) => termoBruto.trim().toLowerCase()),
            distinctUntilChanged(),
            switchMap(
                (termoNormalizado) =>
                    this.buscarNaApiPorTermo(termoNormalizado).pipe(
                        catchError((erro) => {
                            const msg =
                                erro instanceof HttpError
                                    ? erro.message
                                    : "Não foi possível concluir a busca.";
                            this.erroHttp.set(msg);
                            this.estadoRequisicao.set("erro");
                            return of<ResultadoBuscaReativa>({
                                termo: termoNormalizado,
                                itens: [],
                                erro: msg
                            });
                        })
                    ),
                () => {
                    this.requisicoesCanceladas.update((total) => total + 1);
                }
            )
        );
    }

    public static obterInstancia(): ReceitasService {
        if (!ReceitasService.instancia) {
            ReceitasService.instancia = new ReceitasService();
        }
        return ReceitasService.instancia;
    }

    // --- Ações sobre Signals ---

    public alternarReceitaNoCardapio(id: number): ResultadoOperacao {
        const receita = this.receitas().find((r) => r.id === id);
        if (!receita) {
            return { ok: false, mensagem: "Receita não encontrada." };
        }

        const jaEsta = this.cardapioIds().includes(id);

        this.cardapioIds.update((listaAtual) =>
            jaEsta ? listaAtual.filter((item) => item !== id) : [...listaAtual, id]
        );

        return {
            ok: true,
            mensagem: jaEsta
                ? `"${receita.titulo}" removida do planejamento do cardápio.`
                : `"${receita.titulo}" adicionada ao planejamento do cardápio.`
        };
    }

    public limparCardapio(): void {
        this.cardapioIds.set([]);
    }

    public emitirTermoBusca(termo: string): void {
        this.termoBuscaAtual.set(termo.trim().toLowerCase());
        this.estadoRequisicao.set("carregando");
        this.erroHttp.set(null);
        this.termoBusca$.next(termo);
    }

    private buscarNaApiPorTermo(termo: string): Observable<ResultadoBuscaReativa> {
        return this.http.getObservable<Receita[]>("/api/receitas").pipe(
            map((listaApi) => {
                this.receitas.set(listaApi);
                this.estadoRequisicao.set("sucesso");

                if (!termo) {
                    return { termo, itens: listaApi };
                }

                const filtrados = listaApi.filter((receita) => {
                    const bateTitulo = receita.titulo.toLowerCase().includes(termo);
                    const bateIngrediente = receita.ingredientes.some((ing) =>
                        ing.nome.toLowerCase().includes(termo)
                    );
                    return bateTitulo || bateIngrediente;
                });

                return { termo, itens: filtrados };
            })
        );
    }

    public finalizarCarregamentoReativo(): void {
        if (this.estadoRequisicao() === "carregando") {
            this.estadoRequisicao.set("sucesso");
        }
    }

    public simularProximoErroHttp(): void {
        this.http.agendarSimulacaoErro();
    }

    // --- Operações Assíncronas via HttpClient (GET / POST / PUT) ---

    public async carregarReceitasApi(): Promise<ResultadoOperacao> {
        this.estadoRequisicao.set("carregando");
        this.erroHttp.set(null);

        try {
            let dados = await this.http.get<Receita[]>("/api/receitas");

            if (dados.length === 0 && !localStorage.getItem("chefia_api_inicializada")) {
                dados = await this.http.putColecao("/api/receitas", structuredClone(RECEITAS_PADRAO));
                localStorage.setItem("chefia_api_inicializada", "true");
            }

            this.receitas.set(dados);
            this.estadoRequisicao.set("sucesso");

            if (dados.length > 0 && !dados.some((r) => r.id === this.receitaAtivaId())) {
                this.selecionarReceita(dados[0].id);
            }

            return {
                ok: true,
                mensagem: `${dados.length} receita(s) sincronizada(s) com sucesso.`
            };
        } catch (erro) {
            const msg = erro instanceof HttpError ? erro.message : "Erro ao carregar receitas.";
            this.erroHttp.set(msg);
            this.estadoRequisicao.set("erro");
            return { ok: false, mensagem: msg };
        }
    }

    public async adicionarReceitaViaApi(
        titulo: string,
        porcoesBase: number,
        cuidados: string,
        ingredientesTexto: string,
        temposEtapas: number[]
    ): Promise<ResultadoOperacao> {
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

        // Constrói payload conforme contrato CriarReceitaPayload
        const payload: CriarReceitaPayload = {
            titulo: titulo.trim(),
            porcoesBase,
            cuidados: cuidados.trim(),
            ingredientes,
            etapas: temposEtapas.map((tempo, idx) => ({
                nome: `Etapa ${idx + 1} do preparo`,
                tempo
            }))
        };

        const novaReceita: ReceitaDTO = {
            id: Date.now(),
            ...payload
        };

        this.estadoRequisicao.set("carregando");
        this.erroHttp.set(null);

        try {
            const criada = await this.http.post<ReceitaDTO, ReceitaDTO>("/api/receitas", novaReceita);
            this.receitas.update((lista) => [...lista, criada]);
            this.filtroAtual.set("Todas");
            this.termoBuscaAtual.set("");
            this.selecionarReceita(criada.id);
            this.estadoRequisicao.set("sucesso");

            return {
                ok: true,
                mensagem: `Receita "${criada.titulo}" salva na biblioteca com sucesso!`
            };
        } catch (erro) {
            const msg = erro instanceof HttpError ? erro.message : "Não foi possível salvar a receita.";
            this.erroHttp.set(msg);
            this.estadoRequisicao.set("erro");
            return { ok: false, mensagem: msg };
        }
    }

    public async removerReceita(id: number): Promise<ResultadoOperacao> {
        const alvo = this.receitas().find((r) => r.id === id);
        if (!alvo) {
            return { ok: false, mensagem: "Receita não encontrada." };
        }

        this.estadoRequisicao.set("carregando");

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
                } else if (filtrada.length > 0) {
                    this.filtroAtual.set("Todas");
                    this.selecionarReceita(filtrada[0].id);
                } else {
                    this.receitaAtivaId.set(0);
                }
            }

            this.estadoRequisicao.set("sucesso");
            return { ok: true, mensagem: `Receita "${alvo.titulo}" excluída da biblioteca.` };
        } catch (erro) {
            const msg = erro instanceof HttpError ? erro.message : "Erro ao remover receita.";
            this.erroHttp.set(msg);
            this.estadoRequisicao.set("erro");
            return { ok: false, mensagem: msg };
        }
    }

    public async restaurarPadrao(): Promise<ResultadoOperacao> {
        this.estadoRequisicao.set("carregando");
        this.erroHttp.set(null);

        try {
            const restauradas = await this.http.putColecao("/api/receitas", structuredClone(RECEITAS_PADRAO));
            this.receitas.set(restauradas);
            this.filtroAtual.set("Todas");
            this.termoBuscaAtual.set("");
            this.selecionarReceita(restauradas[0].id);
            this.estadoRequisicao.set("sucesso");

            return {
                ok: true,
                mensagem: "Receitas iniciais restauradas com sucesso."
            };
        } catch (erro) {
            const msg = erro instanceof HttpError ? erro.message : "Erro ao restaurar base.";
            this.erroHttp.set(msg);
            this.estadoRequisicao.set("erro");
            return { ok: false, mensagem: msg };
        }
    }

    // --- Cálculos e Regras de Domínio ---

    public calcularTempoTotal(etapas: Etapa[]): number {
        return etapas.reduce((acc, etapa) => acc + etapa.tempo, 0);
    }

    public calcularMediaEtapas(etapas: Etapa[], tempoTotal: number): number {
        return etapas.length === 0 ? 0 : tempoTotal / etapas.length;
    }

    public contarEtapasAcimaLimite(etapas: Etapa[], limite: number = LIMITE_ETAPA_MINUTOS): number {
        return etapas.filter((etapa) => etapa.tempo > limite).length;
    }

    public classificarReceita(tempoTotal: number): ClassificacaoReceita {
        if (tempoTotal <= 45) return "Rápida";
        if (tempoTotal <= 75) return "Moderada";
        return "Demorada";
    }

    // --- Mutações Síncronas ---

    public definirFiltro(filtro: FiltroClassificacao): void {
        this.filtroAtual.set(filtro);
        const filtradas = this.receitasFiltradas();
        if (filtradas.length > 0 && !filtradas.some((r) => r.id === this.receitaAtivaId())) {
            this.selecionarReceita(filtradas[0].id);
        }
    }

    public selecionarReceita(id: number): boolean {
        const encontrada = this.receitas().find((r) => r.id === id);
        if (!encontrada) return false;

        this.receitaAtivaId.set(encontrada.id);
        this.porcoesDesejadas.set(encontrada.porcoesBase);
        this.ingredientesConcluidos.set([]);
        return true;
    }

    public selecionarReceitaPorPreservacao(id: number): boolean {
        if (this.receitaAtivaId() === id && this.receitaAtiva()) {
            return true;
        }
        return this.selecionarReceita(id);
    }

    public alterarPorcoes(novoValor: number): ResultadoOperacao {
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

    public alternarIngrediente(indice: number, concluido: boolean): void {
        this.ingredientesConcluidos.update((atuais) =>
            concluido
                ? Array.from(new Set([...atuais, indice]))
                : atuais.filter((i) => i !== indice)
        );
    }

    private carregarCardapioInicial(): number[] {
        try {
            const bruto = localStorage.getItem(CARDAPIO_STORAGE_KEY);
            const parsed: unknown = bruto ? JSON.parse(bruto) : [];
            return Array.isArray(parsed) ? (parsed as number[]) : [];
        } catch {
            return [];
        }
    }

    private parsearIngredientes(textoBruto: string): Ingrediente[] | null {
        const partes = textoBruto
            .split(",")
            .map((p) => p.trim())
            .filter((p) => p.length > 0);

        if (partes.length === 0) return null;

        const resultado: Ingrediente[] = [];
        for (const parte of partes) {
            const tokens = parte.split(/\s+/);
            if (tokens.length < 3) return null;

            const qtd = Number(tokens[0].replace(",", "."));
            if (Number.isNaN(qtd) || qtd <= 0) return null;

            resultado.push({
                quantidade: qtd,
                unidade: tokens[1],
                nome: tokens.slice(2).join(" ")
            });
        }
        return resultado;
    }
}