import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

/** Erro de uma página: aparece dentro do layout, então o menu continua disponível. */
export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div
      role="alert"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-center"
    >
      <h1 className="font-display text-xl font-semibold">Não foi possível carregar esta página</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Verifique sua conexão e tente novamente. Se continuar, saia da conta e entre de novo.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          onClick={() => {
            reset();
            void router.invalidate();
          }}
        >
          Tentar novamente
        </Button>
        <Button asChild variant="outline">
          <Link to="/dashboard">Voltar para o início</Link>
        </Button>
      </div>
    </div>
  );
}
