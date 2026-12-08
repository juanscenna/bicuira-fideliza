import { describe, expect, it } from "vitest";
import { endpointPushValido } from "@/lib/dominio/push";

describe("endereço de inscrição de push", () => {
  it("aceita os serviços de push dos navegadores", () => {
    expect(endpointPushValido("https://fcm.googleapis.com/fcm/send/abc:APA91b")).toBe(true);
    expect(endpointPushValido("https://updates.push.services.mozilla.com/wpush/v2/gAAAA")).toBe(true);
    expect(endpointPushValido("https://web.push.apple.com/QGuQyavXut")).toBe(true);
    expect(endpointPushValido("https://wns2-bl2p.notify.windows.com/w/?token=BQYAAA")).toBe(true);
  });

  it("recusa qualquer outro endereço", () => {
    expect(endpointPushValido("https://exemplo.com/coleta")).toBe(false);
    expect(endpointPushValido("http://fcm.googleapis.com/fcm/send/abc")).toBe(false);
    expect(endpointPushValido("https://fcm.googleapis.com.exemplo.com/x")).toBe(false);
    expect(endpointPushValido("https://fcm.googleapis.com:8443/x")).toBe(false);
    expect(endpointPushValido("https://usuario:senha@fcm.googleapis.com/x")).toBe(false);
    expect(endpointPushValido("https://169.254.169.254/latest/meta-data")).toBe(false);
    expect(endpointPushValido("não é endereço")).toBe(false);
    expect(endpointPushValido(`https://fcm.googleapis.com/${"a".repeat(1000)}`)).toBe(false);
  });
});
