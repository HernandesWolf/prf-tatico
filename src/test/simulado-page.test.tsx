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
});

describe("SimuladoPage", () => {
  it("vai do início à correção, enviando só os itens respondidos", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SimuladoPage userId="u1" />
      </QueryClientProvider>,
    );

    await screen.findByText("Este simulado terá 2 itens.");
    fireEvent.click(screen.getByRole("button", { name: /iniciar simulado/i }));
    fireEvent.click(screen.getByRole("button", { name: "Certo" }));
    fireEvent.click(screen.getByRole("button", { name: /finalizar simulado/i }));
    fireEvent.click(screen.getByRole("button", { name: /finalizar e registrar respondidas/i }));

    await screen.findByText("Nota líquida");
    expect(mocks.submitAnswer).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Porque sim\./)).toBeTruthy();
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

    await screen.findByText("Este simulado terá 2 itens.");
    fireEvent.click(screen.getByRole("button", { name: /iniciar simulado/i }));
    fireEvent.click(screen.getByRole("button", { name: /finalizar simulado/i }));

    // Volta para a tela inicial, sem correção e sem nenhum envio.
    await screen.findByText("Este simulado terá 2 itens.");
    expect(screen.queryByText("Nota líquida")).toBeNull();
    expect(mocks.submitAnswer).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem("prf-tatico:simulado:u1")).toBeNull();
  });

  it("sair sem registrar descarta mesmo com respostas parciais", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SimuladoPage userId="u1" />
      </QueryClientProvider>,
    );

    await screen.findByText("Este simulado terá 2 itens.");
    fireEvent.click(screen.getByRole("button", { name: /iniciar simulado/i }));
    fireEvent.click(screen.getByRole("button", { name: "Certo" }));
    fireEvent.click(screen.getByRole("button", { name: /sair sem registrar/i }));
    fireEvent.click(screen.getByRole("button", { name: /^sair sem registrar$/i }));

    await screen.findByText("Este simulado terá 2 itens.");
    expect(mocks.submitAnswer).not.toHaveBeenCalled();
  });

  it("descartar no painel de simulado incompleto não registra nada", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SimuladoPage userId="u1" />
      </QueryClientProvider>,
    );

    await screen.findByText("Este simulado terá 2 itens.");
    fireEvent.click(screen.getByRole("button", { name: /iniciar simulado/i }));
    fireEvent.click(screen.getByRole("button", { name: "Certo" }));
    fireEvent.click(screen.getByRole("button", { name: /finalizar simulado/i }));
    expect(screen.getByText(/simulado incompleto/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /descartar sem registrar/i }));

    await screen.findByText("Este simulado terá 2 itens.");
    expect(mocks.submitAnswer).not.toHaveBeenCalled();
  });
});
