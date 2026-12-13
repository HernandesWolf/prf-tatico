// Traduz erros do Supabase Auth para português com orientação acionável.
// Nunca expõe detalhe interno; mensagem desconhecida vira orientação genérica.

export type AuthErrorKind =
  | "credenciais_invalidas"
  | "email_nao_confirmado"
  | "usuario_ja_existe"
  | "senha_fraca"
  | "limite_excedido"
  | "email_invalido"
  | "rede"
  | "desconhecido";

export function classifyAuthError(message: string): AuthErrorKind {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "credenciais_invalidas";
  if (m.includes("email not confirmed")) return "email_nao_confirmado";
  if (m.includes("user already registered") || m.includes("already been registered"))
    return "usuario_ja_existe";
  if (m.includes("password should be") || m.includes("weak password")) return "senha_fraca";
  if (m.includes("rate limit") || m.includes("too many requests")) return "limite_excedido";
  if (m.includes("invalid email") || m.includes("unable to validate email"))
    return "email_invalido";
  if (m.includes("fetch") || m.includes("network")) return "rede";
  return "desconhecido";
}

const MESSAGES: Record<AuthErrorKind, string> = {
  credenciais_invalidas:
    "E-mail ou senha incorretos. Confira se digitou certo — ou use “Esqueceu a senha?” para recuperar o acesso.",
  email_nao_confirmado:
    "Seu e-mail ainda não foi confirmado. Abra o link que enviamos para sua caixa de entrada (ou spam) e tente entrar de novo.",
  usuario_ja_existe:
    "Já existe uma conta com este e-mail. Faça login ou recupere a senha em “Esqueceu a senha?”.",
  senha_fraca: "Senha muito fraca. Use pelo menos 6 caracteres, misturando letras e números.",
  limite_excedido: "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.",
  email_invalido: "Este e-mail não parece válido. Confira a digitação e tente de novo.",
  rede: "Falha de conexão. Verifique sua internet e tente novamente.",
  desconhecido: "Não foi possível concluir agora. Tente novamente em instantes.",
};

export function friendlyAuthError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return MESSAGES[classifyAuthError(message)];
}
