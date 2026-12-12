// Camada plugável de provedor de IA (somente servidor).
//
// Estado atual: nenhuma implementação registrada e nenhuma chamada externa.
// Sem AI_PROVIDER_API_KEY no ambiente do servidor, o provedor é `null` e o
// Mentor funciona só com o motor determinístico (src/lib/mentor.ts).
// Para ligar um provedor no futuro: registrar uma implementação de
// AiProvider aqui, com a chave lida de process.env no servidor — nunca de
// variável VITE_* e nunca exposta ao navegador.

export interface AiProvider {
  name: string;
  generateText(input: { system: string; prompt: string }): Promise<string>;
}

let registeredProvider: AiProvider | null = null;

export function registerAiProvider(provider: AiProvider | null) {
  registeredProvider = provider;
}

export function getAiProvider(): AiProvider | null {
  if (!process.env["AI_PROVIDER_API_KEY"]) return null;
  return registeredProvider;
}

export function aiProviderStatus(): { enabled: boolean; providerName: string | null } {
  const provider = getAiProvider();
  return { enabled: provider !== null, providerName: provider?.name ?? null };
}
