// ==========================================================================
// NÚCLEO DE INJEÇÃO DE DEPENDÊNCIA (Providers, Singleton e inject)
// ==========================================================================

// Token tipado que identifica unicamente um serviço no contêiner de provedores
export class InjectionToken<T> {
    // Propriedade fantasma garante retenção do tipo T na inferência do inject<T>()
    public readonly _tipo?: T;

    constructor(public readonly descricao: string) {}
}

// Contrato de um Provider: associa um Token a uma fábrica de instância única (Singleton)
export interface Provider<T> {
    token: InjectionToken<T>;
    useFactory: () => T;
}

// Registro interno dos provedores configurados na raiz da aplicação
const mapaProviders = new Map<InjectionToken<unknown>, () => unknown>();

// Armazena as instâncias já criadas para garantir o comportamento Singleton
const instanciasSingleton = new Map<InjectionToken<unknown>, unknown>();

// Registra os provedores disponíveis para toda a aplicação (equivalente a providedIn: 'root')
export function registrarProviders(listaProviders: Provider<unknown>[]): void {
    for (const provider of listaProviders) {
        mapaProviders.set(provider.token, provider.useFactory);
    }
}

// Recupera a instância única (Singleton) associada ao Token solicitado
export function inject<T>(token: InjectionToken<T>): T {
    if (instanciasSingleton.has(token)) {
        return instanciasSingleton.get(token) as T;
    }

    const fabrica = mapaProviders.get(token);
    if (!fabrica) {
        throw new Error(`Provider não encontrado para o token: ${token.descricao}`);
    }

    const novaInstancia = fabrica() as T;
    instanciasSingleton.set(token, novaInstancia);
    return novaInstancia;
}