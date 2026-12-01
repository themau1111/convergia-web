export const dynamic = "force-dynamic";

// Liveness stays at /api/health. Readiness must verify the server-to-server path.
export async function GET() {
  const base = process.env.CONTROL_API_URL?.replace(/\/$/, "");
  let available = false;
  if (base) {
    try {
      const response = await fetch(`${base}/ready`, {
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      });
      available = response.ok && (await response.json()).status === "ready";
    } catch {
      available = false;
    }
  }
  return Response.json(
    { status: available ? "ready" : "unavailable", service: "convergia-web", checks: { operations: available } },
    { status: available ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
