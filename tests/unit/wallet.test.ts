// Conteúdo dos cartões de Wallet e geração do .pkpass (com certificado de teste, autoassinado).
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import JSZip from "jszip";
import type { DadosPass } from "@/lib/wallet/dados";

process.env.NEXT_PUBLIC_SUPABASE_URL ??= "http://127.0.0.1:54321";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??= "teste";
process.env.NEXT_PUBLIC_SITE_URL = "https://fideliza.bicuira.com.br";

const dados: DadosPass = {
  clienteId: "11111111-2222-4333-8444-555555555555",
  estabelecimentoId: "e0000000-0000-4000-8000-000000000001",
  slug: "restaurante-teste",
  estabelecimento: "Restaurante Teste",
  logoUrl: null,
  corPrimaria: "#25433D",
  corSecundaria: "#F2EBDD",
  nome: "Ana Souza",
  codigo: "K4827",
  plano: "morador",
  carimbos: 7,
  meta: 10,
  recompensa: "1 prato",
  gastoMinimoCentavos: 1500,
  porEstadia: false,
  modelo: "selos",
  saldo: 0,
  pontosPorReal: 1,
  premios: [],
  serial: "abc123",
  appleAuthToken: "t".repeat(48),
  googleObjectId: null,
  versao: 3,
  atualizadoEm: new Date().toISOString(),
  mensagem: "Hoje tem sobremesa nova!",
  urlCartao: "https://fideliza.bicuira.com.br/restaurante-teste/cartao/x",
  urlPrivacidade: "https://fideliza.bicuira.com.br/restaurante-teste/privacidade",
};

describe("Apple Wallet", () => {
  it("pass.json do tipo storeCard com carimbos, QR, mensagem e verso", async () => {
    const { montarPassJson } = await import("@/lib/wallet/apple");
    const p = montarPassJson(dados, { passTypeId: "pass.br.com.bicuira.fideliza", teamId: "ABCDE12345" });
    expect(p.webServiceURL).toBe("https://fideliza.bicuira.com.br/api/wallet/apple");
    expect(p.organizationName).toBe("Restaurante Teste");
    expect(p.backgroundColor).toBe("rgb(37, 67, 61)");
    expect(p.barcodes[0]).toMatchObject({ format: "PKBarcodeFormatQR", message: "K4827", altText: "K4827" });
    expect(p.storeCard.headerFields[0]).toMatchObject({ value: "7/10", changeMessage: "Seus selos: %@" });
    expect(p.storeCard.primaryFields[0].value).toBe("Faltam 3 para 1 prato");
    const verso = Object.fromEntries(p.storeCard.backFields.map((f) => [f.key, f]));
    expect(verso.mensagem).toMatchObject({ value: "Hoje tem sobremesa nova!", changeMessage: "%@" });
    expect(verso.privacidade.value).toBe(dados.urlPrivacidade);
    expect(verso.bicuira.value).toBe("por Bicuíra Digital");
  });

  it("cartão cheio mostra a recompensa disponível", async () => {
    const { montarPassJson } = await import("@/lib/wallet/apple");
    const p = montarPassJson({ ...dados, carimbos: 10 }, { passTypeId: "p", teamId: "t" });
    expect(p.storeCard.primaryFields[0].value).toBe("Disponível: 1 prato");
  });

  describe("arquivo .pkpass", () => {
    beforeAll(() => {
      // certificados de mentira, só para provar que o arquivo é montado e assinado
      const dir = mkdtempSync(join(tmpdir(), "pass-"));
      const gerar = (nome: string) =>
        execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", `/CN=${nome}`,
          "-keyout", join(dir, `${nome}.key`), "-out", join(dir, `${nome}.pem`)], { stdio: "ignore" });
      gerar("signer");
      gerar("wwdr");
      process.env.APPLE_PASS_TYPE_ID = "pass.br.com.bicuira.teste";
      process.env.APPLE_TEAM_ID = "ABCDE12345";
      process.env.APPLE_PASS_CERT_BASE64 = readFileSync(join(dir, "signer.pem")).toString("base64");
      process.env.APPLE_PASS_KEY_BASE64 = readFileSync(join(dir, "signer.key")).toString("base64");
      process.env.APPLE_WWDR_CERT_BASE64 = readFileSync(join(dir, "wwdr.pem")).toString("base64");
    });

    it("contém pass.json, ícones, manifest e assinatura", async () => {
      const { gerarPkpass } = await import("@/lib/wallet/apple");
      const zip = await JSZip.loadAsync(await gerarPkpass(dados));
      const arquivos = Object.keys(zip.files).sort();
      expect(arquivos).toEqual(expect.arrayContaining(["icon.png", "icon@2x.png", "logo.png", "manifest.json", "pass.json", "signature"]));
      const pass = JSON.parse(await zip.file("pass.json")!.async("string"));
      expect(pass.passTypeIdentifier).toBe("pass.br.com.bicuira.teste");
      expect(pass.serialNumber).toBe("abc123");
      expect(pass.authenticationToken).toBe(dados.appleAuthToken);
    }, 30_000);
  });
});

describe("Google Wallet", () => {
  it("classe por estabelecimento e objeto por cliente", async () => {
    const { montarClasse, montarObjeto } = await import("@/lib/wallet/google");
    const c = montarClasse(dados, "3388000000012345678");
    const o = montarObjeto(dados, "3388000000012345678");
    expect(c.id).toBe("3388000000012345678.estab_e0000000000040008000000000000001");
    expect(c.hexBackgroundColor).toBe("#25433D");
    expect(c.programLogo.sourceUri.uri).toBe("https://fideliza.bicuira.com.br/restaurante-teste/icone/512");
    expect(o.classId).toBe(c.id);
    expect(o.id).toBe("3388000000012345678.cliente_11111111222243338444555555555555");
    expect((o as { loyaltyPoints: { balance: { string: string } } }).loyaltyPoints.balance.string).toBe("7/10");
    expect(o.barcode).toEqual({ type: "QR_CODE", value: "K4827", alternateText: "K4827" });
    expect(o.accountName).toBe("Ana Souza");
    // nome do estabelecimento + tipo de cartão (sem repetir o nome), sem textos longos na frente (o Google corta)
    expect(c.issuerName).toBe("Restaurante Teste");
    expect(c.programName).toBe("Cartão fidelidade");
    expect(o.textModulesData.find((t) => t.id === "recompensa")!.body).toBe("Faltam 3 para 1 prato");
    expect(o.heroImage.sourceUri.uri).toMatch(/\/api\/wallet\/selos\/restaurante-teste\/7-10-morador\.png\?v=\d+-[0-9a-z]+$/);
  });

  it("tema próprio: logo quadrada para o círculo do Google e Instagram", async () => {
    const { montarClasse, montarObjeto } = await import("@/lib/wallet/google");
    const rosa = { ...dados, slug: "comidacaseirarosanorte", logoUrl: "https://fideliza.bicuira.com.br/temas/rosa-norte/logo.png" };
    expect(montarClasse(rosa, "1").programLogo.sourceUri.uri).toMatch(/\/api\/wallet\/logo\/comidacaseirarosanorte\.png\?v=\d+$/);
    const o = montarObjeto(rosa, "1");
    expect(o.linksModuleData.uris.map((u) => u.id)).toContain("instagram");
  });

  it("pousada: regras com hospedagem e recepção", async () => {
    const { montarObjeto } = await import("@/lib/wallet/google");
    const o = montarObjeto({ ...dados, slug: "pousadasonhosdorosa", porEstadia: true, gastoMinimoCentavos: 0 }, "1");
    const regras = o.textModulesData.find((t) => t.id === "regras")!.body;
    expect(regras).toMatch(/hospedagem/);
    expect(regras).toMatch(/recepção/);
    expect(regras).not.toMatch(/caixa|balcão|visita/);
  });
});

describe("Wallet no modelo de pontos", () => {
  const pontos: DadosPass = {
    ...dados,
    modelo: "pontos",
    saldo: 142,
    pontosPorReal: 1,
    premios: [
      { id: "a", nome: "Refri", pontos: 100 },
      { id: "b", nome: "Sobremesa", pontos: 200 },
      { id: "c", nome: "Prato", pontos: 1000 },
    ],
  };

  it("Apple: saldo na frente (avisa quando muda) e prêmios no verso", async () => {
    const { montarPassJson } = await import("@/lib/wallet/apple");
    const p = montarPassJson(pontos, { passTypeId: "pass.br.com.bicuira.fideliza", teamId: "ABCDE12345" });
    expect(p.storeCard.headerFields[0]).toMatchObject({ key: "pontos", label: "PONTOS", value: "142", changeMessage: "Seus pontos: %@" });
    expect(p.storeCard.primaryFields[0].value).toBe("Faltam 58 para Sobremesa");
    const verso = Object.fromEntries(p.storeCard.backFields.map((f) => [f.key, f.value]));
    expect(verso.premios).toBe("100 pontos: Refri\n200 pontos: Sobremesa\n1.000 pontos: Prato");
    expect(verso.regras).toMatch(/R\$ 1 gasto vale 1 ponto/);
    expect(verso.regras).not.toMatch(/selo/);
  });

  it("Google: saldo só na imagem (sem o campo embaixo do QR) e prêmios nos detalhes", async () => {
    const { montarClasse, montarObjeto } = await import("@/lib/wallet/google");
    const o = montarObjeto(pontos, "1") as ReturnType<typeof montarObjeto> & { loyaltyPoints?: unknown };
    expect(o.loyaltyPoints).toBeUndefined(); // o saldo fica só na imagem de destaque
    expect(o.heroImage.sourceUri.uri).toMatch(/\/api\/wallet\/pontos\/restaurante-teste\/142\.png\?v=/);
    const modulos = Object.fromEntries(o.textModulesData.map((t) => [t.id, t.body]));
    expect(modulos.recompensa).toBe("Faltam 58 para Sobremesa");
    // um bloco por prêmio, para todos aparecerem sem abrir
    const premios = o.textModulesData.filter((t) => t.id.startsWith("premio_")).map((t) => [t.header, t.body]);
    expect(premios).toEqual([["100 pontos", "Refri"], ["200 pontos", "Sobremesa"], ["1.000 pontos", "Prato"]]);
    expect(montarClasse(pontos, "1").programName).toBe("Cartão de pontos");
    expect(montarClasse({ ...pontos, tituloWallet: "Dom Café" }, "1").programName).toBe("Dom Café");
  });

  it("Google: escada longa não passa de 10 blocos (o resto vai junto no último)", async () => {
    const { montarObjeto } = await import("@/lib/wallet/google");
    const muitos = Array.from({ length: 12 }, (_, i) => ({ id: String(i), nome: `Prêmio ${i + 1}`, pontos: (i + 1) * 100 }));
    const o = montarObjeto({ ...pontos, premios: muitos, mensagem: "Oi" }, "1");
    expect(o.textModulesData).toHaveLength(10);
    const mais = o.textModulesData.find((t) => t.id === "premios_mais")!;
    expect(mais.body.split("\n")).toHaveLength(12 - 5);
    expect(mais.body).toMatch(/1\.200 pontos: Prêmio 12$/);
  });

  it("a imagem muda quando a escada de prêmios muda", async () => {
    const { montarObjeto } = await import("@/lib/wallet/google");
    const a = montarObjeto(pontos, "1").heroImage.sourceUri.uri;
    const b = montarObjeto({ ...pontos, premios: [{ id: "a", nome: "Refri", pontos: 150 }] }, "1").heroImage.sourceUri.uri;
    expect(a).not.toBe(b);
  });
});

// Regras de todo estabelecimento novo (docs/ONBOARDING-ESTABELECIMENTO.md): o Wallet segue o cartão web.
describe("Regras de tema para o Wallet", () => {
  it("todo tema tem a faixa de selos do Google Wallet com as cores do seu cartão", async () => {
    const { TEMAS } = await import("@/temas/config");
    for (const [id, t] of Object.entries(TEMAS)) {
      expect(t.faixa, id).toBeDefined();
      for (const cor of [t.faixa.fundo, t.faixa.numero, t.faixa.pilula, t.faixa.textoPilula, t.faixa.aro]) expect(cor, id).toBeTruthy();
    }
  });

  it("toda página de cartão própria mostra o Wallet perto do cartão", () => {
    const pasta = join(__dirname, "../../src/temas");
    for (const tema of readdirSync(pasta)) {
      const arquivo = join(pasta, tema, "PaginaCartao.tsx");
      if (!existsSync(arquivo)) continue;
      const codigo = readFileSync(arquivo, "utf8");
      expect(codigo, tema).toContain("{status ? wallet : null}");
      expect(codigo, tema).toContain("{status ? null : wallet}");
    }
  });
});
