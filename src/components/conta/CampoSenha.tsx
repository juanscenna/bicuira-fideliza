"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Campo } from "@/components/ui/Campo";

export function CampoSenha({ nova = false, erro, ajuda }: { nova?: boolean; erro?: string; ajuda?: string }) {
  const [ver, setVer] = useState(false);
  const [senha, setSenha] = useState(""); // um erro em outro campo não apaga o que foi digitado
  return (
    <div className="relative">
      <Campo id="senha" name="senha" value={senha} onChange={(e) => setSenha(e.target.value)} type={ver ? "text" : "password"} rotulo={nova ? "Crie uma senha" : "Senha"} autoComplete={nova ? "new-password" : "current-password"} required erro={erro} ajuda={ajuda} className="w-full pr-14" />
      <button type="button" onClick={() => setVer((v) => !v)} className="absolute right-1 top-8 flex size-11 items-center justify-center rounded-lg text-restinga" aria-label={ver ? "Esconder senha" : "Mostrar senha"}>
        {ver ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
      </button>
    </div>
  );
}
