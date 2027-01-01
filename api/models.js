export async function GET() {
  if (!process.env.GLOBAL_CONFIG) return new Response(null, { status: 503 });

  const url = new URL(process.env.GLOBAL_CONFIG);
  const token = url.searchParams.get("token");
  url.search = "";
  url.pathname += "/item/weeklyModels";

  const snapshot = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(3000),
  })
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);

  if (
    !Array.isArray(snapshot) ||
    !snapshot.every(
      (row) =>
        typeof row?.model === "string" &&
        row.model.trim() &&
        Number.isFinite(row.percentage) &&
        row.percentage > 0,
    ) ||
    snapshot.reduce((total, row) => total + row.percentage, 0) > 100.000001
  ) {
    return new Response(null, { status: 502 });
  }

  const models = snapshot
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 5)
    .map(({ model, percentage }) => ({ model, percentage }));

  return Response.json(models, {
    headers: {
      "Cache-Control": models.length
        ? "public, max-age=300, s-maxage=21600, stale-while-revalidate=86400, stale-if-error=604800"
        : "public, max-age=0, s-maxage=60",
    },
  });
}
