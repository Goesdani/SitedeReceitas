// ==========================================================================
// NÚCLEO REATIVO (Observable, Subject, pipe, map, switchMap e catchError)
// ==========================================================================
// Representa um fluxo assíncrono de valores ao longo do tempo com suporte a cancelamento
export class Observable {
    subscribeFn;
    constructor(subscribeFn) {
        this.subscribeFn = subscribeFn;
    }
    subscribe(observerOrNext) {
        const observer = typeof observerOrNext === "function"
            ? { next: observerOrNext }
            : observerOrNext;
        let fechado = false;
        let teardown;
        const subscription = {
            get closed() {
                return fechado;
            },
            unsubscribe: () => {
                if (!fechado) {
                    fechado = true;
                    if (typeof teardown === "function") {
                        teardown();
                    }
                }
            }
        };
        teardown = this.subscribeFn({
            next: (valor) => {
                if (!fechado)
                    observer.next(valor);
            },
            error: (erro) => {
                if (!fechado) {
                    fechado = true;
                    observer.error?.(erro);
                }
            },
            complete: () => {
                if (!fechado) {
                    fechado = true;
                    observer.complete?.();
                }
            }
        });
        return subscription;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pipe(...operadores) {
        let fluxoAtual = this;
        for (const operador of operadores) {
            fluxoAtual = operador(fluxoAtual);
        }
        return fluxoAtual;
    }
}
// Emissor imperativo que alimenta um Observable a partir de eventos do usuário (ex: input)
export class Subject extends Observable {
    observers = new Set();
    constructor() {
        super((observer) => {
            this.observers.add(observer);
            return () => {
                this.observers.delete(observer);
            };
        });
    }
    next(valor) {
        for (const obs of Array.from(this.observers)) {
            obs.next(valor);
        }
    }
}
// Cria um Observable que emite um valor imediato e completa (usado no fallback do catchError)
export function of(valor) {
    return new Observable((observer) => {
        observer.next(valor);
        observer.complete?.();
    });
}
// Operador map: transforma cada valor emitido pelo stream
export function map(projetor) {
    return (source) => new Observable((observer) => {
        const sub = source.subscribe({
            next: (val) => observer.next(projetor(val)),
            error: (err) => observer.error?.(err),
            complete: () => observer.complete?.()
        });
        return () => sub.unsubscribe();
    });
}
// Operador debounceTime: aguarda uma pausa na digitação antes de disparar o fluxo
export function debounceTime(ms) {
    return (source) => new Observable((observer) => {
        let timerId;
        const sub = source.subscribe({
            next: (val) => {
                if (timerId !== undefined)
                    window.clearTimeout(timerId);
                timerId = window.setTimeout(() => observer.next(val), ms);
            },
            error: (err) => observer.error?.(err),
            complete: () => observer.complete?.()
        });
        return () => {
            if (timerId !== undefined)
                window.clearTimeout(timerId);
            sub.unsubscribe();
        };
    });
}
// Operador distinctUntilChanged: ignora emissões repetidas idênticas à anterior
export function distinctUntilChanged() {
    return (source) => new Observable((observer) => {
        let temAnterior = false;
        let anterior;
        const sub = source.subscribe({
            next: (val) => {
                if (!temAnterior || val !== anterior) {
                    temAnterior = true;
                    anterior = val;
                    observer.next(val);
                }
            },
            error: (err) => observer.error?.(err),
            complete: () => observer.complete?.()
        });
        return () => sub.unsubscribe();
    });
}
// Operador switchMap: cancela (unsubscribe) o Observable interno anterior sempre que chega novo valor
export function switchMap(projetor, aoCancelarAnterior) {
    return (source) => new Observable((observer) => {
        let subInterna = null;
        const subExterna = source.subscribe({
            next: (val) => {
                // Cancela a requisição assíncrona anterior se ainda estiver pendente
                if (subInterna && !subInterna.closed) {
                    subInterna.unsubscribe();
                    aoCancelarAnterior?.();
                }
                subInterna = projetor(val).subscribe({
                    next: (resultado) => observer.next(resultado),
                    error: (err) => observer.error?.(err)
                });
            },
            error: (err) => observer.error?.(err),
            complete: () => observer.complete?.()
        });
        return () => {
            subInterna?.unsubscribe();
            subExterna.unsubscribe();
        };
    });
}
// Operador catchError: intercepta falhas e redireciona para um Observable de recuperação
export function catchError(seletorFallback) {
    return (source) => new Observable((observer) => {
        const sub = source.subscribe({
            next: (val) => observer.next(val),
            error: (err) => {
                seletorFallback(err).subscribe({
                    next: (fallbackVal) => observer.next(fallbackVal),
                    error: (errFallback) => observer.error?.(errFallback),
                    complete: () => observer.complete?.()
                });
            },
            complete: () => observer.complete?.()
        });
        return () => sub.unsubscribe();
    });
}
