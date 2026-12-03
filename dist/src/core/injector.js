// ==========================================================================
// NÚCLEO DE INJEÇÃO DE DEPENDÊNCIA (Providers, Singleton e inject)
// ==========================================================================
// Token tipado que identifica unicamente um serviço no contêiner de provedores
export class InjectionToken {
    descricao;
    // Propriedade fantasma garante retenção do tipo T na inferência do inject<T>()
    _tipo;
    constructor(descricao) {
        this.descricao = descricao;
    }
}
// Registro interno dos provedores configurados na raiz da aplicação
const mapaProviders = new Map();
// Armazena as instâncias já criadas para garantir o comportamento Singleton
const instanciasSingleton = new Map();
// Registra os provedores disponíveis para toda a aplicação (equivalente a providedIn: 'root')
export function registrarProviders(listaProviders) {
    for (const provider of listaProviders) {
        mapaProviders.set(provider.token, provider.useFactory);
    }
}
// Recupera a instância única (Singleton) associada ao Token solicitado
export function inject(token) {
    if (instanciasSingleton.has(token)) {
        return instanciasSingleton.get(token);
    }
    const fabrica = mapaProviders.get(token);
    if (!fabrica) {
        throw new Error(`Provider não encontrado para o token: ${token.descricao}`);
    }
    const novaInstancia = fabrica();
    instanciasSingleton.set(token, novaInstancia);
    return novaInstancia;
}
