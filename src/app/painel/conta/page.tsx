import Link from "next/link";
import { ChevronRight, Download } from "lucide-react";
import { exigirDono } from "@/lib/auth";
import { temPousadas } from "@/lib/dominio/planos";
import { emailAtivo } from "@/lib/email";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { classesBotao } from "@/components/ui/Botao";
import { temaDo } from "@/temas/config";
import { NOME_PLANO } from "@/temas/editavel/visual";
import { FormApagarConta, FormDados } from "./Formularios";

export const metadata = { title: "Conta" };
const H2 = "font-display text-2xl text-restinga";

export default async function Conta() {
  const { estabelecimento: casa, email } = await exigirDono();
  const { data } = await (await supabaseServidor()).from("estabelecimentos").select("contato_privacidade, parceiros_ativo").eq("id", casa.id).single();
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-4xl text-restinga">Conta</h1>
        <p className="[overflow-wrap:anywhere]">{email}</p>
      </div>

      <Link href="/painel/plano" className="toque flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 font-semibold text-restinga">
        <span className="flex-1">Plano: {casa.plano ? NOME_PLANO[casa.plano] : "acordo com a Bicuíra"}</span>
        <ChevronRight aria-hidden className="size-5 shrink-0" />
      </Link>

      <section className="flex flex-col gap-4">
        <h2 className={H2}>Sua casa</h2>
        <FormDados
          nome={casa.nome}
          nomePreso={temaDo(casa.slug) !== "basico"}
          contato={data?.contato_privacidade ?? ""}
          pousadas={casa.plano ? (temPousadas(casa.plano) ? Boolean(data?.parceiros_ativo) : "preso") : null}
        />
      </section>

      <section className="flex flex-col items-start gap-3">
        <h2 className={H2}>Seus clientes</h2>
        <p>Baixe a lista em planilha: nome, celular, visitas e gasto.</p>
        <a href="/painel/clientes/csv" download className={classesBotao("secundario")}><Download aria-hidden className="size-5" /> Baixar a lista</a>
      </section>

      {emailAtivo() ? (
        <section className="flex flex-col items-start gap-3">
          <h2 className={H2}>Senha</h2>
          <p>Enviamos um código para o seu e‑mail.</p>
          <Link href="/entrar/esqueci" className={classesBotao("secundario")}>Trocar a senha</Link>
        </section>
      ) : null}

      {casa.plano ? (
        <section className="flex flex-col gap-3">
          <h2 className={H2}>Apagar a conta</h2>
          <FormApagarConta />
        </section>
      ) : null}
    </div>
  );
}
