import { useState } from "react";
import { BookOpenCheck, CheckCircle2, ChevronDown, ShieldCheck } from "lucide-react";

const FAQ_ITEMS = [
  {
    question: "Nunca estudei para concurso. Posso começar?",
    answer:
      "Sim. Comece pelo básico e avance um assunto de cada vez. Você não precisa saber tudo antes de começar.",
  },
  {
    question: "Preciso estudar várias horas por dia?",
    answer:
      "Não precisa estudar tudo de uma vez. Organize o tempo que você tem e avance aos poucos.",
  },
  {
    question: "Preciso ter computador para estudar?",
    answer:
      "Você pode abrir a plataforma pelo navegador do celular. É necessário ter acesso à internet.",
  },
  {
    question: "Como vou saber se estou aprendendo?",
    answer:
      "Responda às questões e leia as explicações. Elas ajudam a perceber o que você entendeu e o que precisa estudar novamente.",
  },
  {
    question: "Preciso conhecer todas as matérias antes de começar?",
    answer:
      "Não. Você pode começar por uma matéria e conhecer as outras aos poucos.",
  },
];

const STARTING_POINTS = [
  "Comece pelo básico, mesmo que esteja começando do zero.",
  "Estude no seu ritmo, com o tempo que você tem.",
  "Aprenda com questões e explicações.",
  "Conheça os custos antes de contratar.",
];

export function TrustAndFaqSections() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-[#071426] text-slate-100">
      <section
        aria-labelledby="welcome-title"
        className="border-b border-white/10 py-14 sm:py-18"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="mb-3 text-sm font-semibold tracking-wide text-amber-400">
              VOCÊ PODE COMEÇAR
            </p>
            <h2
              id="welcome-title"
              className="text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl"
            >
              Nunca estudou para concurso? Pode começar daqui.
            </h2>
            <ul className="mt-7 grid gap-4 sm:grid-cols-2">
              {STARTING_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-3 text-base leading-relaxed sm:text-lg">
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-1 h-5 w-5 shrink-0 text-amber-400"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <p className="mt-8 border-l-2 border-amber-400 pl-4 text-lg leading-relaxed font-semibold text-amber-200 sm:text-xl">
              O importante é começar. Um assunto de cada vez.
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="question-trust-title"
        className="border-b border-white/10 py-12 sm:py-16"
      >
        <div className="mx-auto grid max-w-5xl gap-5 px-4 sm:px-6 md:grid-cols-[auto_1fr] md:items-start lg:px-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/10 text-amber-300">
            <BookOpenCheck aria-hidden="true" className="h-6 w-6" />
          </div>
          <div className="max-w-3xl">
            <h2 id="question-trust-title" className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
              Como funciona uma questão comentada
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-300 sm:text-lg">
              Cada questão publicada apresenta o gabarito, uma explicação e a indicação da fonte.
              Essa fonte é usada como referência para conferir o conteúdo. Questões feitas com
              apoio de inteligência artificial não são apresentadas como questões oficiais.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-amber-300">
              <ShieldCheck aria-hidden="true" className="h-4 w-4" />
              Consulte a fonte e entenda a resposta.
            </p>
          </div>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-title" className="py-14 sm:py-18">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <p className="mb-3 text-sm font-semibold tracking-wide text-amber-400">
            DÚVIDAS FREQUENTES
          </p>
          <h2 id="faq-title" className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            Perguntas de quem está começando
          </h2>
          <div className="mt-7 divide-y divide-white/15 border-y border-white/15">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openFaq === index;
              const answerId = `home-faq-answer-${index}`;

              return (
                <div key={item.question} className="py-1">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      className="flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left text-base font-semibold text-slate-100 transition-colors hover:text-amber-200 focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-4 focus-visible:ring-offset-[#071426] focus-visible:outline-none sm:text-lg"
                    >
                      <span className="min-w-0 break-words">{item.question}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-5 w-5 shrink-0 text-amber-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                  </h3>
                  <div
                    id={answerId}
                    hidden={!isOpen}
                    className="max-w-2xl pr-2 pb-5 text-base leading-relaxed text-slate-300 sm:pr-8"
                  >
                    {item.answer}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
