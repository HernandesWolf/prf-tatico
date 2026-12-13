import { describe, expect, it } from "vitest";
import { classifyAuthError, friendlyAuthError } from "@/lib/auth-errors";

describe("erros de autenticação em português", () => {
  it("traduz credenciais inválidas com orientação", () => {
    expect(classifyAuthError("Invalid login credentials")).toBe("credenciais_invalidas");
    expect(friendlyAuthError(new Error("Invalid login credentials"))).toContain("Esqueceu a senha");
  });

  it("orienta sobre e-mail não confirmado e conta existente", () => {
    expect(friendlyAuthError(new Error("Email not confirmed"))).toContain("caixa de entrada");
    expect(friendlyAuthError(new Error("User already registered"))).toContain(
      "Já existe uma conta",
    );
  });

  it("nunca vaza mensagem interna desconhecida", () => {
    const msg = friendlyAuthError(new Error("pq: relation auth.users does not exist"));
    expect(msg).not.toContain("auth.users");
    expect(msg).toContain("Tente novamente");
  });
});
