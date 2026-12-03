// ==========================================================================
// NÚCLEO HTTP CLIENT (GET/POST Promise + GET Observable cancelável)
// ==========================================================================

import { InjectionToken } from "./injector.js";
import { Observable } from "./rx.js";

export class HttpError extends Error {
    constructor(
        public readonly status: number,
        message: string
    ) {
        super(message);
        this.name = "HttpError";
    }
}

export const HTTP_CLIENT_TOKEN = new InjectionToken<HttpClient>("HttpClient");

const API_STORAGE_KEY = "chefia_api_receitas_v2";

export class HttpClient {
    private static instancia: HttpClient | null = null;
    private simularErroProximaRequisicao = false;

    private constructor() {}

    public static obterInstancia(): HttpClient {
        if (!HttpClient.instancia) {
            HttpClient.instancia = new HttpClient();
        }
        return HttpClient.instancia;
    }

    public agendarSimulacaoErro(): void {
        this.simularErroProximaRequisicao = true;
    }

    // Retorna um Observable cancelável para integração direta com switchMap do RxJS
    public getObservable<T>(endpoint: string): Observable<T> {
        return new Observable<T>((observer) => {
            const timerId = window.setTimeout(() => {
                if (this.simularErroProximaRequisicao) {
                    this.simularErroProximaRequisicao = false;
                    observer.error?.(
                        new HttpError(503, `Falha HTTP 503 na busca reativa GET ${endpoint}.`)
                    );
                    return;
                }

                if (endpoint === "/api/receitas") {
                    const bruto = localStorage.getItem(API_STORAGE_KEY);
                    const dados = (bruto ? JSON.parse(bruto) : []) as T;
                    observer.next(dados);
                    observer.complete?.();
                    return;
                }

                observer.error?.(new HttpError(404, `Endpoint GET não encontrado: ${endpoint}`));
            }, 450);

            // Função de teardown: executada automaticamente quando switchMap cancela o stream
            return () => {
                window.clearTimeout(timerId);
            };
        });
    }

    public async get<T>(endpoint: string): Promise<T> {
        await this.aguardarRede(450);

        if (this.simularErroProximaRequisicao) {
            this.simularErroProximaRequisicao = false;
            throw new HttpError(503, `Falha HTTP 503 ao consultar GET ${endpoint}. Servidor indisponível.`);
        }

        if (endpoint === "/api/receitas") {
            const bruto = localStorage.getItem(API_STORAGE_KEY);
            return (bruto ? JSON.parse(bruto) : []) as T;
        }

        throw new HttpError(404, `Endpoint GET não encontrado: ${endpoint}`);
    }

    public async post<TBody, TResponse>(endpoint: string, body: TBody): Promise<TResponse> {
        await this.aguardarRede(550);

        if (this.simularErroProximaRequisicao) {
            this.simularErroProximaRequisicao = false;
            throw new HttpError(500, `Erro HTTP 500 ao enviar POST ${endpoint}. Não foi possível salvar.`);
        }

        if (endpoint === "/api/receitas") {
            const bruto = localStorage.getItem(API_STORAGE_KEY);
            const atuais = (bruto ? JSON.parse(bruto) : []) as TResponse[];
            const atualizados = [...atuais, body as unknown as TResponse];
            localStorage.setItem(API_STORAGE_KEY, JSON.stringify(atualizados));
            return body as unknown as TResponse;
        }

        throw new HttpError(404, `Endpoint POST não encontrado: ${endpoint}`);
    }

    public async putColecao<T>(endpoint: string, colecao: T[]): Promise<T[]> {
        await this.aguardarRede(300);
        if (endpoint === "/api/receitas") {
            localStorage.setItem(API_STORAGE_KEY, JSON.stringify(colecao));
            return colecao;
        }
        throw new HttpError(404, `Endpoint PUT não encontrado: ${endpoint}`);
    }

    private aguardarRede(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}