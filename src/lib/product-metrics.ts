import { env } from "cloudflare:workers";

const settings: { PRODUCT_METRICS_ENABLED?: string } = env;
export const productMetricsEnabled = settings.PRODUCT_METRICS_ENABLED === "1";

const sources = {
    threads: "Threads",
    naver_blog: "네이버 블로그",
};

export function detailSource(request: Request) {
    const referrer = request.headers.get("Referer");
    if (!referrer) return;
    try {
        const { hostname } = new URL(referrer);
        if (["threads.com", "www.threads.com", "threads.net", "www.threads.net"].includes(hostname)) return "threads";
        if (["blog.naver.com", "m.blog.naver.com"].includes(hostname)) return "naver_blog";
    } catch {
        return;
    }
}

export function referringProduct(request: Request) {
    const { headers } = request;
    if (headers.has("Sec-Purpose") || headers.has("Purpose") ||
        /bot|crawler|spider|preview|facebookexternalhit|slack-imgproxy/i.test(headers.get("User-Agent") ?? "")) return;
    const referrer = headers.get("Referer");
    if (!referrer) return;
    try {
        const from = new URL(referrer);
        if (from.origin !== new URL(request.url).origin) return;
        const match = /^\/products\/([^/]+)\/?$/.exec(from.pathname);
        if (match) return decodeURIComponent(match[1]);
    } catch {
        return;
    }
}

type Metric = { kind: "display" } |
    { kind: "purchase_click"; offerId: string; outcome: "redirect_sent" | "suspended" | "error" };

export function recordProductMetric(request: Request, metric: Metric) {
    if (!productMetricsEnabled) return;
    if (request.method !== (metric.kind === "display" ? "POST" : "GET")) return;
    const productId = referringProduct(request);
    if (!productId) return;

    const key = new URL(request.url).searchParams.get("source");
    const source = key && Object.hasOwn(sources, key) ? sources[key as keyof typeof sources] : undefined;
    const now = new Date();
    const date = new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
    console.info("PICKTELLI_METRIC " + JSON.stringify({
        ...metric,
        productId,
        source,
        date,
        occurredAt: now.toISOString(),
    }));
}
