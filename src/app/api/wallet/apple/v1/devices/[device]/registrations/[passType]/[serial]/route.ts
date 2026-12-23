// Web service da Apple: registrar / cancelar o registro de um aparelho para receber atualizações do pass.
import { supabaseAdmin } from "@/lib/supabase/admin";
import { autorizarPass } from "@/lib/wallet/web-service";

// Formatos da Apple, com folga. O teto por cartão evita que um pass baixado registre aparelhos inventados.
const APARELHO_VALIDO = /^[A-Za-z0-9._-]{8,128}$/;
const PUSH_VALIDO = /^[0-9a-fA-F]{32,200}$/;
const MAX_APARELHOS_POR_CARTAO = 10;

type Ctx = RouteContext<"/api/wallet/apple/v1/devices/[device]/registrations/[passType]/[serial]">;

export async function POST(req: Request, { params }: Ctx) {
  const { device, passType, serial } = await params;
  if (!(await autorizarPass(req, passType, serial))) return new Response(null, { status: 401 });
  const corpo = (await req.json().catch(() => ({}))) as { pushToken?: unknown } | null;
  const pushToken = corpo?.pushToken;
  if (!APARELHO_VALIDO.test(device) || typeof pushToken !== "string" || !PUSH_VALIDO.test(pushToken)) return new Response(null, { status: 400 });

  const admin = supabaseAdmin();
  const { data: permitido } = await admin.rpc("consumir_limite", { p_chave: `apple-registro:${serial}`, p_maximo: 60, p_janela_segundos: 3600 });
  if (permitido !== true) return new Response(null, { status: 429 });
  const { data: existente } = await admin
    .from("registros_apple")
    .select("serial")
    .eq("device_library_id", device)
    .eq("serial", serial)
    .maybeSingle();
  if (!existente) {
    const { count, error } = await admin.from("registros_apple").select("serial", { count: "exact", head: true }).eq("serial", serial);
    if (error || (count ?? 0) >= MAX_APARELHOS_POR_CARTAO) return new Response(null, { status: error ? 503 : 403 });
  }
  await admin.from("dispositivos_apple").upsert({ device_library_id: device, push_token: pushToken });
  if (existente) return new Response(null, { status: 200 });
  await admin.from("registros_apple").insert({ device_library_id: device, serial });
  return new Response(null, { status: 201 });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { device, passType, serial } = await params;
  if (!(await autorizarPass(req, passType, serial))) return new Response(null, { status: 401 });
  const admin = supabaseAdmin();
  await admin.from("registros_apple").delete().eq("device_library_id", device).eq("serial", serial);
  const { count, error } = await admin.from("registros_apple").select("serial", { count: "exact", head: true }).eq("device_library_id", device);
  if (!error && count === 0) await admin.from("dispositivos_apple").delete().eq("device_library_id", device);
  return new Response(null, { status: 200 });
}
