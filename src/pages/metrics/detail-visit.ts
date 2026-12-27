import type { APIRoute } from "astro";
import { productMetricsEnabled, recordProductMetric } from "../../lib/product-metrics";

export const POST: APIRoute = ({ request, url }) => {
    const headers = { "Cache-Control": "no-store" };
    if (!productMetricsEnabled) return new Response(null, { status: 404, headers });
    if (request.headers.get("Origin") !== url.origin) return new Response(null, { status: 403, headers });
    recordProductMetric(request, { kind: "display" });
    return new Response(null, { status: 204, headers });
};
