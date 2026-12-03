// ==========================================================================
// MOCKS DE AMBIENTE (DOM, localStorage, CustomEvent e Espiões)
// Conceitos: Mocks e isolamento de ambiente para testes rápidos no terminal
// ==========================================================================
export class MockClassList {
    elemento;
    constructor(elemento) {
        this.elemento = elemento;
    }
    add(...tokens) {
        const atuais = new Set(this.elemento.className.split(/\s+/).filter(Boolean));
        for (const token of tokens) {
            atuais.add(token);
        }
        this.elemento.className = Array.from(atuais).join(" ");
    }
    remove(...tokens) {
        const remover = new Set(tokens);
        const atuais = this.elemento.className
            .split(/\s+/)
            .filter((c) => c && !remover.has(c));
        this.elemento.className = atuais.join(" ");
    }
    toggle(token, force) {
        const possui = this.contains(token);
        const deveAdicionar = force !== undefined ? force : !possui;
        if (deveAdicionar) {
            this.add(token);
        }
        else {
            this.remove(token);
        }
        return deveAdicionar;
    }
    contains(token) {
        return this.elemento.className.split(/\s+/).includes(token);
    }
}
export class MockElement {
    tagName;
    className = "";
    classList;
    textContent = "";
    innerHTML = "";
    href = "";
    type = "";
    checked = false;
    style = {};
    children = [];
    attributes = {};
    listeners = new Map();
    constructor(tagName) {
        this.tagName = tagName.toUpperCase();
        this.classList = new MockClassList(this);
    }
    setAttribute(nome, valor) {
        this.attributes[nome] = valor;
    }
    getAttribute(nome) {
        return this.attributes[nome] ?? null;
    }
    appendChild(filho) {
        this.children.push(filho);
        return filho;
    }
    addEventListener(tipo, callback) {
        const lista = this.listeners.get(tipo) ?? [];
        lista.push(callback);
        this.listeners.set(tipo, lista);
    }
    dispatchEvent(event) {
        const tipo = event.type ?? "";
        const lista = this.listeners.get(tipo) ?? [];
        for (const fn of lista) {
            fn(event);
        }
        return true;
    }
    // Simula interação real de clique do usuário no componente
    click() {
        this.dispatchEvent({ type: "click" });
    }
    // Busca recursiva por seletor simples (tag ou atributo) para asserções de comportamento e acessibilidade
    querySelectorAll(tag) {
        const alvo = tag.toUpperCase();
        const encontrados = [];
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
    dados = new Map();
    getItem(chave) {
        return this.dados.get(chave) ?? null;
    }
    setItem(chave, valor) {
        this.dados.set(chave, valor);
    }
    removeItem(chave) {
        this.dados.delete(chave);
    }
    clear() {
        this.dados.clear();
    }
}
// Instala mocks globais no Node antes de importar componentes DOM
export function instalarAmbienteDomMock() {
    const storage = new MockStorage();
    Object.assign(globalThis, {
        localStorage: storage,
        window: {
            setTimeout: globalThis.setTimeout.bind(globalThis),
            clearTimeout: globalThis.clearTimeout.bind(globalThis),
            location: { hash: "" },
            addEventListener: () => { }
        },
        document: {
            createElement: (tag) => new MockElement(tag),
            getElementById: () => null,
            querySelectorAll: () => [],
            addEventListener: () => { }
        }
    });
    return { storage };
}
