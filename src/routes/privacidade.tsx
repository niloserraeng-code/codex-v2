import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Footer } from "@/components/Footer";
import { isDemoMode } from "@/lib/app-mode";
import { demoLegalDocuments } from "@/demo/legal";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Aviso de Privacidade — Consult Agenda Fácil" },
      { name: "description", content: "Como tratamos os dados no Consult Agenda Fácil." },
      { property: "og:title", content: "Aviso de Privacidade" },
      { property: "og:description", content: "Modelo inicial. Precisa de revisão profissional." },
    ],
  }),
  component: LegalPage("privacidade"),
});

function LegalPage(slug: string) {
  return function Page() {
    const [doc, setDoc] = useState<{ title: string; content: string } | null>(null);
    useEffect(() => {
      if (isDemoMode()) {
        setDoc(demoLegalDocuments.privacidade);
        return;
      }
      supabase
        .from("legal_documents")
        .select("title,content")
        .eq("slug", slug)
        .maybeSingle()
        .then(({ data }) => setDoc(data as { title: string; content: string } | null));
    }, []);
    return (
      <div className="min-h-screen flex flex-col bg-[var(--cream)]">
        <main className="flex-1 mx-auto max-w-2xl px-5 py-10">
          <h1 className="text-3xl font-extrabold text-[var(--forest-deep)]">
            {doc?.title ?? "Carregando…"}
          </h1>
          <div className="mt-4 card-soft whitespace-pre-line text-sm">{doc?.content}</div>
          <p className="mt-4 text-xs text-[var(--muted-foreground)]">
            Este é um modelo inicial. Recomenda-se revisão profissional antes da operação
            definitiva.
          </p>
        </main>
        <Footer />
      </div>
    );
  };
}
