// ==========================================================================
// NÚCLEO REATIVO (Observable, Subject, pipe, map, switchMap e catchError)
// ==========================================================================

export interface Subscription {
    unsubscribe: () => void;
    closed: boolean;
}

export interface Observer<T> {
    next: (valor: T) => void;
    error?: (erro: unknown) => void;
    complete?: () => void;
}

export type OperatorFunction<T, R> = (source: Observable<T>) => Observable<R>;

// Representa um fluxo assíncrono de valores ao longo do tempo com suporte a cancelamento
export class Observable<T> {
    constructor(
        private readonly subscribeFn: (observer: Observer<T>) => (() => void) | void
    ) {}

    public subscribe(observerOrNext: Observer<T> | ((valor: T) => void)): Subscription {
        const observer: Observer<T> =
            typeof observerOrNext === "function"
                ? { next: observerOrNext }
                : observerOrNext;

        let fechado = false;
        let teardown: (() => void) | void;

        const subscription: Subscription = {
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
            next: (valor: T) => {
                if (!fechado) observer.next(valor);
            },
            error: (erro: unknown) => {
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

    // Sobrecargas tipadas para encadear operadores no pipe mantendo inferência automática
    public pipe<A>(op1: OperatorFunction<T, A>): Observable<A>;
    public pipe<A, B>(op1: OperatorFunction<T, A>, op2: OperatorFunction<A, B>): Observable<B>;
    public pipe<A, B, C>(
        op1: OperatorFunction<T, A>,
        op2: OperatorFunction<A, B>,
        op3: OperatorFunction<B, C>
    ): Observable<C>;
    public pipe<A, B, C, D>(
        op1: OperatorFunction<T, A>,
        op2: OperatorFunction<A, B>,
        op3: OperatorFunction<B, C>,
        op4: OperatorFunction<C, D>
    ): Observable<D>;
    public pipe<A, B, C, D, E>(
        op1: OperatorFunction<T, A>,
        op2: OperatorFunction<A, B>,
        op3: OperatorFunction<B, C>,
        op4: OperatorFunction<C, D>,
        op5: OperatorFunction<D, E>
    ): Observable<E>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public pipe(...operadores: OperatorFunction<any, any>[]): Observable<any> {
        let fluxoAtual: Observable<unknown> = this;
        for (const operador of operadores) {
            fluxoAtual = operador(fluxoAtual);
        }
        return fluxoAtual;
    }
}

// Emissor imperativo que alimenta um Observable a partir de eventos do usuário (ex: input)
export class Subject<T> extends Observable<T> {
    private observers: Set<Observer<T>> = new Set();

    constructor() {
        super((observer) => {
            this.observers.add(observer);
            return () => {
                this.observers.delete(observer);
            };
        });
    }

    public next(valor: T): void {
        for (const obs of Array.from(this.observers)) {
            obs.next(valor);
        }
    }
}

// Cria um Observable que emite um valor imediato e completa (usado no fallback do catchError)
export function of<T>(valor: T): Observable<T> {
    return new Observable<T>((observer) => {
        observer.next(valor);
        observer.complete?.();
    });
}

// Operador map: transforma cada valor emitido pelo stream
export function map<T, R>(projetor: (valor: T) => R): OperatorFunction<T, R> {
    return (source: Observable<T>) =>
        new Observable<R>((observer) => {
            const sub = source.subscribe({
                next: (val) => observer.next(projetor(val)),
                error: (err) => observer.error?.(err),
                complete: () => observer.complete?.()
            });
            return () => sub.unsubscribe();
        });
}

// Operador debounceTime: aguarda uma pausa na digitação antes de disparar o fluxo
export function debounceTime<T>(ms: number): OperatorFunction<T, T> {
    return (source: Observable<T>) =>
        new Observable<T>((observer) => {
            let timerId: number | undefined;
            const sub = source.subscribe({
                next: (val) => {
                    if (timerId !== undefined) window.clearTimeout(timerId);
                    timerId = window.setTimeout(() => observer.next(val), ms);
                },
                error: (err) => observer.error?.(err),
                complete: () => observer.complete?.()
            });
            return () => {
                if (timerId !== undefined) window.clearTimeout(timerId);
                sub.unsubscribe();
            };
        });
}

// Operador distinctUntilChanged: ignora emissões repetidas idênticas à anterior
export function distinctUntilChanged<T>(): OperatorFunction<T, T> {
    return (source: Observable<T>) =>
        new Observable<T>((observer) => {
            let temAnterior = false;
            let anterior: T;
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
export function switchMap<T, R>(
    projetor: (valor: T) => Observable<R>,
    aoCancelarAnterior?: () => void
): OperatorFunction<T, R> {
    return (source: Observable<T>) =>
        new Observable<R>((observer) => {
            let subInterna: Subscription | null = null;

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
export function catchError<T>(
    seletorFallback: (erro: unknown) => Observable<T>
): OperatorFunction<T, T> {
    return (source: Observable<T>) =>
        new Observable<T>((observer) => {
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