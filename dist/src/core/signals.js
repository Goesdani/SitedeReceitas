// ==========================================================================
// NÚCLEO REATIVO DE ESTADO: Signals (signal, update, computed, effect)
// ==========================================================================
// Pilha global que rastreia qual computed ou effect está lendo signals no momento
const pilhaExecucao = [];
// Cria um estado reativo atômico que notifica dependentes ao sofrer set() ou update()
export function signal(valorInicial) {
    let valorAtual = valorInicial;
    const inscritos = new Set();
    const ler = () => {
        const observadorAtivo = pilhaExecucao[pilhaExecucao.length - 1];
        if (observadorAtivo) {
            inscritos.add(observadorAtivo);
        }
        return valorAtual;
    };
    const notificar = () => {
        for (const fn of Array.from(inscritos)) {
            fn();
        }
    };
    ler.set = (novoValor) => {
        if (!Object.is(valorAtual, novoValor)) {
            valorAtual = novoValor;
            notificar();
        }
    };
    // Atualiza o valor com base no estado anterior de forma imutável
    ler.update = (atualizador) => {
        ler.set(atualizador(valorAtual));
    };
    return ler;
}
// Cria um estado derivado somente-leitura recalculado automaticamente quando suas dependências mudam
export function computed(calculo) {
    let valorCache;
    let sujo = true;
    const inscritos = new Set();
    const invalidar = () => {
        if (!sujo) {
            sujo = true;
            for (const fn of Array.from(inscritos)) {
                fn();
            }
        }
    };
    return () => {
        const observadorAtivo = pilhaExecucao[pilhaExecucao.length - 1];
        if (observadorAtivo) {
            inscritos.add(observadorAtivo);
        }
        if (sujo) {
            pilhaExecucao.push(invalidar);
            try {
                valorCache = calculo();
                sujo = false;
            }
            finally {
                pilhaExecucao.pop();
            }
        }
        return valorCache;
    };
}
// Executa um efeito colateral imediatamente e o reexecuta sempre que qualquer signal lido mudar
export function effect(efeitoFn) {
    const executar = () => {
        pilhaExecucao.push(executar);
        try {
            efeitoFn();
        }
        finally {
            pilhaExecucao.pop();
        }
    };
    executar();
}
