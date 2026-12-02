import { NextResponse } from "next/server";
import {
  getAnalyticsStorageConfig,
  probeAnalyticsStorage,
} from "@/lib/analytics/store";

export async function GET() {
  const config = getAnalyticsStorageConfig();
  const hasEnv =
    config.hasEndpoint &&
    config.hasAccessKey &&
    config.hasSecret &&
    config.hasBucket;

  if (!hasEnv) {
    return NextResponse.json({
      ok: true,
      storage: "missing",
      config,
      message:
        "R2 manquant sur Vercel. Ajoute R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME puis Redeploy.",
    });
  }

  const probe = await probeAnalyticsStorage();

  return NextResponse.json({
    ok: true,
    storage: probe.ok ? "r2" : "r2_error",
    config,
    error: probe.error ?? null,
    message: probe.ok
      ? "R2 OK — ecriture test reussie."
      : `R2 detecte mais ecriture impossible: ${probe.error}. Verifie les values (sans guillemets, sans espace) et Redeploy.`,
  });
}
