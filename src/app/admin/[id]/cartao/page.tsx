import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { exigirSuperAdmin } from "@/lib/auth";
import { dadosDoEditor } from "@/lib/editor";
import { Editor } from "@/components/editor/Editor";

/** O mesmo editor do dono, usado pela Bicuíra nas criações do Profissional: sem cadeados. */
export default async function PaginaCartaoAdmin({ params }: PageProps<"/admin/[id]/cartao">) {
  await exigirSuperAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const dados = await dadosDoEditor(id);
  if (!dados) notFound();
  return (
    <div className="flex flex-col gap-4">
      <Link href={`/admin/${id}`} className="flex min-h-11 items-center gap-1 self-start font-semibold text-restinga">
        <ChevronLeft aria-hidden className="size-5" /> {dados.casa.nome}
      </Link>
      <Editor {...dados} bicuira />
    </div>
  );
}
