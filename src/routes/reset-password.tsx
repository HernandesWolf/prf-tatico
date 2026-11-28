import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir Senha — PRF TÁTICO" },
      { name: "description", content: "Defina uma nova senha para sua conta PRF TÁTICO." },
      { property: "og:title", content: "Redefinir Senha — PRF TÁTICO" },
      { property: "og:description", content: "Recuperação segura de senha no PRF TÁTICO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isRecovery, setIsRecovery] = useState(false);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    const params = new URLSearchParams(window.location.search);
    const hasRecoveryToken =
      hash.includes("type=recovery") || params.get("type") === "recovery";

    if (hasRecoveryToken) {
      setIsRecovery(true);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsRecovery(true);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (data.session && hasRecoveryToken) {
        setIsRecovery(true);
      }
      setChecking(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("As senhas informadas não coincidem.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setDone(true);
      toast.success("Senha atualizada com sucesso!");
      setTimeout(() => {
        navigate({ to: "/dashboard", replace: true });
      }, 1400);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível atualizar a senha.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border px-4 sm:px-8">
        <Link to="/" className="inline-flex items-center gap-3">
          <ArrowLeft className="h-4 w-4 text-muted-foreground" />
          <BrandMark />
        </Link>
        <ThemeToggle />
      </header>

      <main className="tactical-grid flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-7 shadow-lg">
          {checking ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : done ? (
            <div className="space-y-3 py-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
              <h1 className="font-display text-2xl font-bold">Senha redefinida</h1>
              <p className="text-sm text-muted-foreground">
                Redirecionando para sua Central de Comando...
              </p>
            </div>
          ) : !isRecovery ? (
            <div className="space-y-4 py-4 text-center">
              <KeyRound className="mx-auto h-9 w-9 text-muted-foreground" />
              <h1 className="font-display text-xl font-bold">Link inválido ou expirado</h1>
              <p className="text-sm text-muted-foreground">
                Solicite um novo link de recuperação de senha para continuar.
              </p>
              <Button asChild className="w-full">
                <Link to="/auth" search={{ mode: "forgot", redirect: undefined }}>
                  Solicitar novo link
                </Link>
              </Button>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold">Definir nova senha</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Escolha uma senha forte com pelo menos 6 caracteres.
              </p>
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="new-password">Nova senha</Label>
                  <Input
                    id="new-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirm-password">Confirmar nova senha</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
                <Button type="submit" disabled={submitting} className="w-full font-semibold">
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Salvar nova senha
                </Button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}