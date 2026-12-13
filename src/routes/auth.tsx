import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { classifyAuthError, friendlyAuthError } from "@/lib/auth-errors";
import { useTheme } from "@/lib/theme";

type AuthMode = "login" | "signup" | "forgot";

// Google OAuth remains hidden until provider credentials are configured in Supabase.
const GOOGLE_OAUTH_ENABLED = false;

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>) => ({
    mode: (search["mode"] === "signup" || search["mode"] === "forgot"
      ? search["mode"]
      : "login") as AuthMode,
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Acesso à Plataforma — PRF TÁTICO" },
      {
        name: "description",
        content: "Entre ou crie sua conta no PRF TÁTICO para acessar sua Central de Comando.",
      },
      { property: "og:title", content: "Acesso à Plataforma — PRF TÁTICO" },
      { property: "og:description", content: "Autenticação segura no PRF TÁTICO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function sanitizeRedirect(path?: string): string {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/auth")) {
    return "/dashboard";
  }
  return path;
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { theme } = useTheme();

  const [mode, setMode] = useState<AuthMode>(search.mode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    setMode(search.mode);
  }, [search.mode]);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) {
        navigate({ to: sanitizeRedirect(search.redirect), replace: true });
      }
    });
    return () => {
      active = false;
    };
  }, [navigate, search.redirect]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim();
    setFormError(null);
    setNeedsConfirmation(false);
    if (!cleanEmail) {
      setFormError("Informe um e-mail válido.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setResetSent(true);
        toast.success("Link de recuperação enviado para o seu e-mail.");
        return;
      }

      if (password.length < 6) {
        setFormError("A senha deve ter pelo menos 6 caracteres.");
        return;
      }

      if (mode === "signup") {
        if (!fullName.trim()) {
          setFormError("Informe seu nome completo.");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: fullName.trim() },
          },
        });
        if (error) throw error;
        if (data.session) {
          toast.success("Conta criada! Bem-vindo ao PRF TÁTICO.");
          navigate({ to: "/onboarding", replace: true });
        } else {
          setConfirmationSent(true);
          toast.success("Cadastro realizado! Verifique seu e-mail para confirmar a conta.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        toast.success("Acesso autorizado.");
        navigate({ to: sanitizeRedirect(search.redirect), replace: true });
      }
    } catch (err) {
      const message = friendlyAuthError(err);
      setFormError(message);
      if (err instanceof Error && classifyAuthError(err.message) === "email_nao_confirmado") {
        setNeedsConfirmation(true);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResendConfirmation() {
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      setNeedsConfirmation(false);
      setConfirmationSent(true);
    } catch (err) {
      setFormError(friendlyAuthError(err));
    } finally {
      setResending(false);
    }
  }

  async function handleOAuth(provider: "google") {
    setOauthLoading(provider);
    try {
      const target = sanitizeRedirect(search.redirect);
      if (target !== "/dashboard") {
        window.sessionStorage.setItem("prf_post_auth_redirect", target);
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}${target}` },
      });
      if (error) {
        toast.error(error.message || "Falha no login social.");
      }
    } finally {
      setOauthLoading(null);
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
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md rounded-xl border border-border bg-card p-7 shadow-lg"
        >
          {confirmationSent ? (
            <div className="space-y-4 py-4 text-center">
              <MailCheck className="mx-auto h-10 w-10 text-primary" />
              <h1 className="font-display text-2xl font-bold">Confirme seu e-mail</h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Enviamos um link de confirmação para{" "}
                <strong className="text-foreground">{email}</strong>. Abra sua caixa de entrada (ou
                spam) e confirme sua conta antes de entrar.
              </p>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => {
                  setConfirmationSent(false);
                  setMode("login");
                }}
              >
                Voltar para o login
              </Button>
            </div>
          ) : resetSent ? (
            <div className="space-y-4 py-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
              <h1 className="font-display text-2xl font-bold">Verifique seu e-mail</h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Se existir uma conta cadastrada com{" "}
                <strong className="text-foreground">{email}</strong>, enviamos instruções para
                redefinir sua senha.
              </p>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => {
                  setResetSent(false);
                  setMode("login");
                }}
              >
                Voltar para o login
              </Button>
            </div>
          ) : (
            <>
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight">
                  {mode === "login"
                    ? "Entrar na Central de Comando"
                    : mode === "signup"
                      ? "Criar conta no PRF TÁTICO"
                      : "Recuperar acesso"}
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {mode === "login"
                    ? "Acesse seu edital verticalizado, sessões e indicadores reais."
                    : mode === "signup"
                      ? "Comece sua preparação estratégica com dados persistentes."
                      : "Informe seu e-mail para receber o link de redefinição."}
                </p>
              </div>

              {GOOGLE_OAUTH_ENABLED && mode !== "forgot" && (
                <div className="mt-6 space-y-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={oauthLoading !== null}
                    onClick={() => handleOAuth("google")}
                    style={
                      theme === "dark"
                        ? { backgroundColor: "#131314", borderColor: "#8E918F", color: "#E3E3E3" }
                        : { backgroundColor: "#FFFFFF", borderColor: "#747775", color: "#1F1F1F" }
                    }
                    className="h-10 w-full justify-center gap-2.5 px-3 text-sm font-medium"
                  >
                    {oauthLoading === "google" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        aria-hidden="true"
                      >
                        <path
                          fill="#4285F4"
                          d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                        />
                      </svg>
                    )}
                    Continuar com Google
                  </Button>
                  <div className="relative my-5">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-border" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-card px-2 text-muted-foreground">ou por e-mail</span>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                {mode === "signup" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="full-name">Nome completo</Label>
                    <Input
                      id="full-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ex.: Rafael Almeida"
                      autoComplete="name"
                      required
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                    autoComplete="email"
                    required
                  />
                </div>

                {mode !== "forgot" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Senha</Label>
                      {mode === "login" && (
                        <button
                          type="button"
                          onClick={() => setMode("forgot")}
                          className="text-xs text-primary hover:underline"
                        >
                          Esqueceu a senha?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        minLength={6}
                        required
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                        className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {formError && (
                  <div
                    role="alert"
                    className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    <p>{formError}</p>
                    {needsConfirmation && (
                      <button
                        type="button"
                        disabled={resending}
                        onClick={() => void handleResendConfirmation()}
                        className="mt-1 font-medium underline underline-offset-2 disabled:opacity-60"
                      >
                        {resending ? "Reenviando…" : "Reenviar e-mail de confirmação"}
                      </button>
                    )}
                  </div>
                )}

                <Button type="submit" disabled={loading} className="h-10 w-full font-semibold">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {mode === "login"
                    ? "Entrar"
                    : mode === "signup"
                      ? "Criar conta"
                      : "Enviar link de recuperação"}
                </Button>
              </form>

              <div className="mt-6 text-center text-sm text-muted-foreground">
                {mode === "login" ? (
                  <>
                    Ainda não tem conta?{" "}
                    <button
                      type="button"
                      onClick={() => setMode("signup")}
                      className="font-medium text-primary hover:underline"
                    >
                      Criar conta
                    </button>
                  </>
                ) : (
                  <>
                    Já possui conta?{" "}
                    <button
                      type="button"
                      onClick={() => setMode("login")}
                      className="font-medium text-primary hover:underline"
                    >
                      Fazer login
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </motion.div>
      </main>
    </div>
  );
}
