// ==========================================================================
// MOCKS DE AMBIENTE (DOM, localStorage, CustomEvent e Espiões)
// Conceitos: Mocks e isolamento de ambiente para testes rápidos no terminal
// ==========================================================================

type EventListenerMock = (event: unknown) => void;

export class MockClassList {
    constructor(private readonly elemento: MockElement) {}

    public add(...tokens: string[]): void {
        const atuais = new Set(this.elemento.className.split(/\s+/).filter(Boolean));
        for (const token of tokens) {
            atuais.add(token);
        }
        this.elemento.className = Array.from(atuais).join(" ");
    }

    public remove(...tokens: string[]): void {
        const remover = new Set(tokens);
        const atuais = this.elemento.className
            .split(/\s+/)
            .filter((c) => c && !remover.has(c));
        this.elemento.className = atuais.join(" ");
    }

    public toggle(token: string, force?: boolean): boolean {
        const possui = this.contains(token);
        const deveAdicionar = force !== undefined ? force : !possui;
        if (deveAdicionar) {
            this.add(token);
        } else {
            this.remove(token);
        }
        return deveAdicionar;
    }

    public contains(token: string): boolean {
        return this.elemento.className.split(/\s+/).includes(token);
    }
}

export class MockElement {
    public tagName: string;
    public className = "";
    public classList: MockClassList;
    public textContent = "";
    public innerHTML = "";
    public href = "";
    public type = "";
    public checked = false;
    public style: Record<string, string> = {};
    public children: MockElement[] = [];
    public attributes: Record<string, string> = {};
    private listeners: Map<string, EventListenerMock[]> = new Map();

    constructor(tagName: string) {
        this.tagName = tagName.toUpperCase();
        this.classList = new MockClassList(this);
    }

    public setAttribute(nome: string, valor: string): void {
        this.attributes[nome] = valor;
    }

    public getAttribute(nome: string): string | null {
        return this.attributes[nome] ?? null;
    }

    public appendChild(filho: MockElement): MockElement {
        this.children.push(filho);
        return filho;
    }

    public addEventListener(tipo: string, callback: EventListenerMock): void {
        const lista = this.listeners.get(tipo) ?? [];
        lista.push(callback);
        this.listeners.set(tipo, lista);
    }

    public dispatchEvent(event: unknown): boolean {
        const tipo = (event as { type?: string }).type ?? "";
        const lista = this.listeners.get(tipo) ?? [];
        for (const fn of lista) {
            fn(event);
        }
        return true;
    }

    // Simula interação real de clique do usuário no componente
    public click(): void {
        this.dispatchEvent({ type: "click" });
    }

    // Busca recursiva por seletor simples (tag ou atributo) para asserções de comportamento e acessibilidade
    public querySelectorAll(tag: string): MockElement[] {
        const alvo = tag.toUpperCase();
        const encontrados: MockElement[] = [];
        for (const filho of this.children) {
            if (filho.tagName === alvo) {
                encontrados.push(filho);
            }
            encontrados.push(...filho.querySelectorAll(tag));
        }
        return encontrados;
    }
}

export class MockStorage {
    private dados = new Map<string, string>();

    public getItem(chave: string): string | null {
        return this.dados.get(chave) ?? null;
    }

    public setItem(chave: string, valor: string): void {
        this.dados.set(chave, valor);
    }

    public removeItem(chave: string): void {
        this.dados.delete(chave);
    }

    public clear(): void {
        this.dados.clear();
    }
}

// Instala mocks globais no Node antes de importar componentes DOM
export function instalarAmbienteDomMock(): { storage: MockStorage } {
    const storage = new MockStorage();

    Object.assign(globalThis, {
        localStorage: storage,
        window: {
            setTimeout: globalThis.setTimeout.bind(globalThis),
            clearTimeout: globalThis.clearTimeout.bind(globalThis),
            location: { hash: "" },
            addEventListener: () => {}
        },
        document: {
            createElement: (tag: string) => new MockElement(tag),
            getElementById: () => null,
            querySelectorAll: () => [],
            addEventListener: () => {}
        }
    });

    return { storage };
}