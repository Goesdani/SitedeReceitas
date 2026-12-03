// ==========================================================================
// NÚCLEO HTTP CLIENT (GET/POST Promise + GET Observable cancelável)
// ==========================================================================
import { InjectionToken } from "./injector.js";
import { Observable } from "./rx.js";
export class HttpError extends Error {
    status;
    constructor(status, message) {
        super(message);
        this.status = status;
        this.name = "HttpError";
    }
}
export const HTTP_CLIENT_TOKEN = new InjectionToken("HttpClient");
const API_STORAGE_KEY = "chefia_api_receitas_v2";
export class HttpClient {
    static instancia = null;
    simularErroProximaRequisicao = false;
    constructor() { }
    static obterInstancia() {
        if (!HttpClient.instancia) {
            HttpClient.instancia = new HttpClient();
        }
        return HttpClient.instancia;
    }
    agendarSimulacaoErro() {
        this.simularErroProximaRequisicao = true;
    }
    // Retorna um Observable cancelável para integração direta com switchMap do RxJS
    getObservable(endpoint) {
        return new Observable((observer) => {
            const timerId = window.setTimeout(() => {
                if (this.simularErroProximaRequisicao) {
                    this.simularErroProximaRequisicao = false;
                    observer.error?.(new HttpError(503, `Falha HTTP 503 na busca reativa GET ${endpoint}.`));
                    return;
                }
                if (endpoint === "/api/receitas") {
                    const bruto = localStorage.getItem(API_STORAGE_KEY);
                    const dados = (bruto ? JSON.parse(bruto) : []);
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
    async get(endpoint) {
        await this.aguardarRede(450);
        if (this.simularErroProximaRequisicao) {
            this.simularErroProximaRequisicao = false;
            throw new HttpError(503, `Falha HTTP 503 ao consultar GET ${endpoint}. Servidor indisponível.`);
        }
        if (endpoint === "/api/receitas") {
            const bruto = localStorage.getItem(API_STORAGE_KEY);
            return (bruto ? JSON.parse(bruto) : []);
        }
        throw new HttpError(404, `Endpoint GET não encontrado: ${endpoint}`);
    }
    async post(endpoint, body) {
        await this.aguardarRede(550);
        if (this.simularErroProximaRequisicao) {
            this.simularErroProximaRequisicao = false;
            throw new HttpError(500, `Erro HTTP 500 ao enviar POST ${endpoint}. Não foi possível salvar.`);
        }
        if (endpoint === "/api/receitas") {
            const bruto = localStorage.getItem(API_STORAGE_KEY);
            const atuais = (bruto ? JSON.parse(bruto) : []);
            const atualizados = [...atuais, body];
            localStorage.setItem(API_STORAGE_KEY, JSON.stringify(atualizados));
            return body;
        }
        throw new HttpError(404, `Endpoint POST não encontrado: ${endpoint}`);
    }
    async putColecao(endpoint, colecao) {
        await this.aguardarRede(300);
        if (endpoint === "/api/receitas") {
            localStorage.setItem(API_STORAGE_KEY, JSON.stringify(colecao));
            return colecao;
        }
        throw new HttpError(404, `Endpoint PUT não encontrado: ${endpoint}`);
    }
    aguardarRede(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}
