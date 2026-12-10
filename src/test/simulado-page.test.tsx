import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SimuladoPage } from "@/components/pedagogy/Simulado";

const mocks = vi.hoisted(() => ({
  submitAnswer: vi.fn(async () => ({ is_correct: true })),
  revealQuestionAnswer: vi.fn(async () => ({ correct_index: 0, explanation: "Porque sim." })),
}));

vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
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
    fireEvent.click(screen.getByRole("button", { name: /sim, finalizar/i }));

    await screen.findByText("Nota líquida");
    expect(mocks.submitAnswer).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Porque sim\./)).toBeTruthy();
    expect(screen.getByText(/1 C · 0 E · 1 em branco · líquida 1/)).toBeTruthy();
  });
});
