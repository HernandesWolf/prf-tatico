import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SimuladoPage } from "@/components/pedagogy/Simulado";

const mocks = vi.hoisted(() => ({
  submitAnswer: vi.fn(async () => ({ is_correct: true })),
  revealQuestionAnswer: vi.fn(async () => ({ correct_index: 0, explanation: "Porque sim." })),
}));

vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    search,
    children,
    ...props
  }: {
    to: string;
    search?: Record<string, string>;
    children: React.ReactNode;
  }) => (
    <a href={search ? `${to}?${new URLSearchParams(search)}` : to} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("@/lib/pedagogy.functions", () => mocks);
vi.mock("@/lib/pedagogy-queries", () => ({
  questionCatalogPageQueryOptions: () => ({
    queryKey: ["question-catalog-page"],
    queryFn: async () => ({
      items: [1, 2].map((n) => ({
        id: `q${n}`,
        prompt: `Enunciado ${n}`,
        options: ["Certo", "Errado"],
        subject: "Informática",
        source: "Teste",
      })),
      facets: { subjects: ["Informática"] },
    }),
  }),
}));

beforeEach(() => {
  mocks.submitAnswer.mockClear();
  mocks.revealQuestionAnswer.mockClear();
});

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  window.localStorage.clear();
});

describe("SimuladoPage", () => {
  it("vai do início à correção, enviando só os itens respondidos", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SimuladoPage userId="u1" />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("tab", { name: /treino focado/i }));
    await screen.findByText("Este simulado terá 2 itens.");
    fireEvent.click(screen.getByRole("button", { name: /iniciar simulado/i }));
    fireEvent.click(screen.getByRole("button", { name: "Certo" }));
    fireEvent.click(screen.getByRole("button", { name: /finalizar simulado/i }));
    fireEvent.click(screen.getByRole("button", { name: /finalizar e registrar respondidas/i }));

    await screen.findByText("Nota líquida");
    expect(mocks.submitAnswer).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText(/Porque sim\./).length).toBeGreaterThan(0);
    expect(screen.getByText(/1 C · 0 E · 1 em branco · líquida 1/)).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /praticar questões de informática/i }).getAttribute("href"),
    ).toBe("/questoes?disciplina=Inform%C3%A1tica");
  });
  it("finalizar sem responder descarta sem registrar nem mostrar nota zero", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SimuladoPage userId="u1" />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("tab", { name: /treino focado/i }));
    await screen.findByText("Este simulado terá 2 itens.");
    fireEvent.click(screen.getByRole("button", { name: /iniciar simulado/i }));
    fireEvent.click(screen.getByRole("button", { name: /finalizar simulado/i }));

    // Volta para a tela inicial, sem correção e sem nenhum envio.
    fireEvent.click(screen.getByRole("tab", { name: /treino focado/i }));
    fireEvent.click(screen.getByRole("tab", { name: /treino focado/i }));
    await screen.findByText("Este simulado terá 2 itens.");
    expect(screen.queryByText("Nota líquida")).toBeNull();
    expect(mocks.submitAnswer).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem("prf-tatico:simulado:v2:u1")).toBeNull();
  });

  it("sair sem registrar descarta mesmo com respostas parciais", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SimuladoPage userId="u1" />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("tab", { name: /treino focado/i }));
    fireEvent.click(screen.getByRole("tab", { name: /treino focado/i }));
    await screen.findByText("Este simulado terá 2 itens.");
    fireEvent.click(screen.getByRole("button", { name: /iniciar simulado/i }));
    fireEvent.click(screen.getByRole("button", { name: "Certo" }));
    fireEvent.click(screen.getByRole("button", { name: /sair sem registrar/i }));
    fireEvent.click(screen.getByRole("button", { name: /^sair sem registrar$/i }));

    fireEvent.click(screen.getByRole("tab", { name: /treino focado/i }));
    fireEvent.click(screen.getByRole("tab", { name: /treino focado/i }));
    await screen.findByText("Este simulado terá 2 itens.");
    expect(mocks.submitAnswer).not.toHaveBeenCalled();
  });

  it("descartar no painel de simulado incompleto não registra nada", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SimuladoPage userId="u1" />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("tab", { name: /treino focado/i }));
    fireEvent.click(screen.getByRole("tab", { name: /treino focado/i }));
    await screen.findByText("Este simulado terá 2 itens.");
    fireEvent.click(screen.getByRole("button", { name: /iniciar simulado/i }));
    fireEvent.click(screen.getByRole("button", { name: "Certo" }));
    fireEvent.click(screen.getByRole("button", { name: /finalizar simulado/i }));
    expect(screen.getByText(/simulado incompleto/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /descartar sem registrar/i }));

    fireEvent.click(screen.getByRole("tab", { name: /treino focado/i }));
    fireEvent.click(screen.getByRole("tab", { name: /treino focado/i }));
    await screen.findByText("Este simulado terá 2 itens.");
    expect(mocks.submitAnswer).not.toHaveBeenCalled();
  });

  it("prova completa é o modo em destaque e monta com o acervo disponível", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SimuladoPage userId="u1" />
      </QueryClientProvider>,
    );

    expect(screen.getByRole("tab", { name: /prova completa/i })).toBeTruthy();
    // Sem prova montada, nenhum botão de imprimir na tela de montagem.
    expect(screen.queryByRole("button", { name: /imprimir/i })).toBeNull();
    // Seletor de língua visível, grande e antes do tempo de prova.
    const ingles = screen.getByRole("button", { name: /^inglês/i });
    const espanhol = screen.getByRole("button", { name: /^espanhol/i });
    expect(ingles).toBeTruthy();
    expect(espanhol).toBeTruthy();
    const tempo = screen.getByLabelText(/tempo de prova/i);
    expect(ingles.compareDocumentPosition(tempo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Sem escolher a língua estrangeira, não começa — como na inscrição.
    await screen.findByText(/escolha inglês ou espanhol/i);
    expect(
      (screen.getByRole("button", { name: /iniciar prova completa/i }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /^inglês/i }));
    await screen.findByText(/esta prova terá 2 de 120 itens/i);
    expect(window.localStorage.getItem("prf-tatico:lingua-estrangeira:u1")).toBe("ingles");
    fireEvent.click(screen.getByRole("button", { name: /iniciar prova completa/i }));
    // Abre como caderno aberto: itens em sequência e folha de respostas acessível.
    expect(await screen.findByText(/caderno de prova/i)).toBeTruthy();
    expect(screen.getAllByText(/folha de respostas/i).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /bloco i · item 1/i })).toBeTruthy();
    // Troca de língua visível dentro da prova, sem ficar preso à preferência.
    expect(screen.getAllByText(/língua estrangeira:/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /^espanhol$/i }));
    expect(await screen.findByText(/remonta só os itens de língua/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /trocar língua/i }));
    fireEvent.click(screen.getByRole("button", { name: /item 1: marcar certo/i }));
    expect(screen.getByText(/marcado: certo/i)).toBeTruthy();
    // E dá para voltar à resolução item a item.
    fireEvent.click(screen.getByRole("button", { name: /^item a item$/i }));
    expect(await screen.findByText(/item 1 · informática/i)).toBeTruthy();
  });
});

describe("rascunho antigo do simulado", () => {
  it("descarta rascunho pré-escolha-de-língua em vez de retomar prova mista", async () => {
    window.sessionStorage.setItem(
      "prf-tatico:simulado:u1",
      JSON.stringify({
        entries: [
          {
            question: {
              id: "q1",
              prompt: "Item antigo",
              options: ["Certo", "Errado"],
              subject: "Língua Estrangeira",
              source: "Teste",
            },
            attemptId: "a1",
            selected: null,
            seconds: 0,
          },
        ],
        current: 0,
        shownAt: Date.now(),
        endsAt: Date.now() + 60_000,
        finished: false,
        mode: "prova-completa",
      }),
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SimuladoPage userId="u1" />
      </QueryClientProvider>,
    );
    // Cai na montagem (com seletor de língua), não na prova antiga.
    expect(await screen.findByRole("button", { name: /^espanhol/i })).toBeTruthy();
    expect(screen.queryByText(/item antigo/i)).toBeNull();
    expect(window.sessionStorage.getItem("prf-tatico:simulado:u1")).toBeNull();
  });
});
