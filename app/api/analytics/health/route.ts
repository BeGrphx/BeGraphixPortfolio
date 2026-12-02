import { NextResponse } from "next/server";

export async function GET() {
  const hasR2 = Boolean(
    process.env.R2_ENDPOINT &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME,
  );

  return NextResponse.json({
    ok: true,
    storage: hasR2 ? "r2" : "missing",
    message: hasR2
      ? "R2 configure — les stats peuvent etre stockees."
      : "R2 manquant sur Vercel. Ajoute R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME puis Redeploy.",
  });
}
