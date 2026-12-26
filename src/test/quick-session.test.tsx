import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuickSession } from "@/components/study/QuickSession";

const mocks = vi.hoisted(() => ({
  listPracticeQuestionsPage: vi.fn(),
  submitAnswer: vi.fn(),
  revealQuestionAnswer: vi.fn(),
  sessions: [] as Array<{ subject_name: string; studied_at: string }>,
}));

vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));
vi.mock("@/lib/pedagogy.functions", () => mocks);
vi.mock("@/lib/queries", () => ({
  queryKeys: { studySessions: ["study-sessions"], editalProgress: ["edital-progress"] },
  profileQueryOptions: () => ({ queryKey: ["profile"], queryFn: async () => null }),
  studySessionsQueryOptions: () => ({
    queryKey: ["study-sessions"],
    queryFn: async () => mocks.sessions,
  }),
}));

const question = (n: number) => ({
  id: `q${n}`,
  prompt: `Enunciado ${n}`,
  options: ["Certo", "Errado"],
  question_type: "certo_errado",
  origin_type: "ai_generated",
  source: "Fonte de teste",
  source_url: null,
});

beforeEach(() => {
  mocks.sessions = [];
  mocks.listPracticeQuestionsPage.mockReset().mockResolvedValue({
    items: [1, 2, 3, 4, 5].map(question),
  });
  mocks.submitAnswer.mockReset().mockResolvedValue({ is_correct: false });
  mocks.revealQuestionAnswer
    .mockReset()
    .mockResolvedValue({ correct_index: 1, explanation: "Porque sim." });
});
afterEach(cleanup);

const renderSession = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: 0 } } })}>
      <QuickSession />
    </QueryClientProvider>,
  );

const click = (role: "button" | "radio", name: string | RegExp) =>
  fireEvent.click(screen.getByRole(role, { name }));

describe("sessão curta", () => {
  it("conta nova vai da explicação à vitória em 5 questões", async () => {
    renderSession();
    fireEvent.click(
      await screen.findByRole("button", { name: "Fazer minhas 5 primeiras questões" }),
    );

    for (let n = 1; n <= 5; n++) {
      expect(screen.getByText(`Questão ${n} de 5`)).toBeTruthy();
      click("radio", "Certo");
      click("button", "Responder");
      await screen.findByText("Ainda não — e tudo bem.");
      expect(screen.getByText("Resposta certa: Errado")).toBeTruthy();
      click("button", n === 5 ? "Ver meu resultado" : "Próxima questão");
    }

    expect(screen.getByText("Estudo de hoje feito")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Concluir por hoje" })).toBeTruthy();
    expect(mocks.submitAnswer).toHaveBeenCalledTimes(5);
  });

  it("com histórico muda o convite", async () => {
    mocks.sessions = [{ subject_name: "Física", studied_at: "2020-01-01T12:00:00Z" }];
    renderSession();
    expect(await screen.findByRole("button", { name: "Começar as 5 questões" })).toBeTruthy();
  });

  it("falha no envio permite tentar de novo com a mesma tentativa", async () => {
    mocks.submitAnswer.mockRejectedValueOnce(new Error("rede"));
    renderSession();
    fireEvent.click(await screen.findByRole("button", { name: /primeiras questões/ }));
    click("radio", "Certo");
    click("button", "Responder");
    fireEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));
    await screen.findByText("Porque sim.");
    const [first, second] = mocks.submitAnswer.mock.calls;
    expect(first?.[0].data.attempt_id).toBe(second?.[0].data.attempt_id);
  });

  it("erro ao carregar mostra saída, nunca tela vazia", async () => {
    mocks.listPracticeQuestionsPage.mockRejectedValue(new Error("rede"));
    renderSession();
    const retry = await screen.findByRole("button", { name: "Tentar de novo" }, { timeout: 4000 });
    expect(retry).toBeTruthy();
    expect(screen.getByRole("link", { name: "Voltar ao início" })).toBeTruthy();
  });
});
