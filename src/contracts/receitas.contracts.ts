// ==========================================================================
// CONTRATOS DE DADOS E API (DTOs, Payloads e Estados de Requisição)
// Conceito: Contratos explícitos garantem segurança de tipos ponta a ponta
// ==========================================================================

export type StatusRequisicao = "ocioso" | "carregando" | "sucesso" | "erro";

export interface IngredienteDTO {
    quantidade: number;
    unidade: string;
    nome: string;
    observacao?: string;
}

export interface EtapaDTO {
    nome: string;
    tempo: number;
}

export interface ReceitaDTO {
    readonly id: number;
    titulo: string;
    porcoesBase: number;
    cuidados: string;
    ingredientes: IngredienteDTO[];
    etapas: EtapaDTO[];
}

// Contrato de entrada exigido para criação de nova receita via POST
export interface CriarReceitaPayload {
    titulo: string;
    porcoesBase: number;
    cuidados: string;
    ingredientes: IngredienteDTO[];
    etapas: EtapaDTO[];
}

// Envelope padronizado de resposta da camada de API
export interface ApiResponse<T> {
    status: number;
    timestamp: string;
    dados: T;
}