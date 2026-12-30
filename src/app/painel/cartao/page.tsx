import { redirect } from "next/navigation";
import { exigirDono } from "@/lib/auth";
import { dadosDoEditor } from "@/lib/editor";
import { Editor } from "@/components/editor/Editor";

export default async function PaginaCartao() {
  const { estabelecimento } = await exigirDono();
  const dados = await dadosDoEditor(estabelecimento.id);
  if (!dados) redirect("/painel");
  return <Editor {...dados} />;
}
