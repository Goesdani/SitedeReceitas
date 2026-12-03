// ==========================================================================
// NÚCLEO REATIVO DE ESTADO: Signals (signal, update, computed, effect)
// ==========================================================================

type Computation = () => void;

// Pilha global que rastreia qual computed ou effect está lendo signals no momento
const pilhaExecucao: Computation[] = [];

export interface WritableSignal<T> {
    (): T;
    set: (novoValor: T) => void;
    update: (atualizador: (valorAtual: T) => T) => void;
}

export type Signal<T> = () => T;

// Cria um estado reativo atômico que notifica dependentes ao sofrer set() ou update()
export function signal<T>(valorInicial: T): WritableSignal<T> {
    let valorAtual = valorInicial;
    const inscritos = new Set<Computation>();

    const ler = (): T => {
        const observadorAtivo = pilhaExecucao[pilhaExecucao.length - 1];
        if (observadorAtivo) {
            inscritos.add(observadorAtivo);
        }
        return valorAtual;
    };

    const notificar = (): void => {
        for (const fn of Array.from(inscritos)) {
            fn();
        }
    };

    ler.set = (novoValor: T): void => {
        if (!Object.is(valorAtual, novoValor)) {
            valorAtual = novoValor;
            notificar();
        }
    };

    // Atualiza o valor com base no estado anterior de forma imutável
    ler.update = (atualizador: (valorAtual: T) => T): void => {
        ler.set(atualizador(valorAtual));
    };

    return ler;
}

// Cria um estado derivado somente-leitura recalculado automaticamente quando suas dependências mudam
export function computed<T>(calculo: () => T): Signal<T> {
    let valorCache: T;
    let sujo = true;
    const inscritos = new Set<Computation>();

    const invalidar = (): void => {
        if (!sujo) {
            sujo = true;
            for (const fn of Array.from(inscritos)) {
                fn();
            }
        }
    };

    return (): T => {
        const observadorAtivo = pilhaExecucao[pilhaExecucao.length - 1];
        if (observadorAtivo) {
            inscritos.add(observadorAtivo);
        }

        if (sujo) {
            pilhaExecucao.push(invalidar);
            try {
                valorCache = calculo();
                sujo = false;
            } finally {
                pilhaExecucao.pop();
            }
        }

        return valorCache;
    };
}

// Executa um efeito colateral imediatamente e o reexecuta sempre que qualquer signal lido mudar
export function effect(efeitoFn: () => void): void {
    const executar = (): void => {
        pilhaExecucao.push(executar);
        try {
            efeitoFn();
        } finally {
            pilhaExecucao.pop();
        }
    };

    executar();
}