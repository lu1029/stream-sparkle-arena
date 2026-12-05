import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Radio } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable";
import { useLiveUser } from "@/hooks/use-live-user";

export const Route = createFileRoute("/entrar")({
  head: () => ({
    meta: [
      { title: "LiveScope — Entrar" },
      { name: "description", content: "Acesse seu histórico privado de partidas e eventos da live." },
      { property: "og:title", content: "LiveScope — Entrar" },
      { property: "og:description", content: "Acesso privado ao histórico da sua live." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignInPage,
});

function SignInPage() {
  const navigate = useNavigate();
  const { signedIn, loading } = useLiveUser();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function signIn(provider: "google" | "lovable") {
    setBusy(provider);
    setError("");
    sessionStorage.setItem("livescope.afterAuth", "/historico");
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) {
      setError("Não foi possível entrar. Tente novamente.");
      setBusy("");
      return;
    }
    if (!result.redirected) {
      setBusy("");
      await navigate({ to: "/historico" });
    }
  }

  return <main className="signin-page">
    <section className="signin-card">
      <span className="brand-mark"><Radio size={28} /></span>
      <div className="eyebrow">HISTÓRICO PRIVADO</div>
      <h1>Sua live, guardada para depois<span className="title-dot">.</span></h1>
      <p>Entre para salvar partidas, resultados, mensagens e presentes. Somente você verá seus registros.</p>
      {signedIn ? <Button onClick={() => void navigate({ to: "/historico" })}>Abrir meu histórico</Button> : <>
        <Button disabled={Boolean(busy) || loading} onClick={() => void signIn("google")}>Continuar com Google</Button>
        <Button variant="outline" disabled={Boolean(busy) || loading} onClick={() => void signIn("lovable")}><LovableMark />Continuar com Lovable</Button>
      </>}
      {busy && <small>Abrindo conexão segura…</small>}
      {error && <p role="alert" className="signin-error">{error}</p>}
    </section>
  </main>;
}
