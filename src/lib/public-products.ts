import { z } from "astro/zod";

const weight = z.object({ value: z.number().positive(), unit: z.literal("kg") });
const evidence = z.object({
    sourceLabel: z.string().min(1),
    checkedOn: z.iso.date(),
    url: z.url({ protocol: /^https$/ }).optional().catch(undefined),
});
const offerSchema = z.object({
    id: z.string().min(1),
    sellerName: z.string().min(1),
    bagWeight: weight.optional(),
    bagCount: z.number().int().positive().optional(),
    totalWeight: weight.extend({ calculated: z.literal(true) }).optional(),
    evidence: z.object({ bagWeight: evidence.optional(), bagCount: evidence.optional() }),
    purchase: z.object({
        status: z.enum(["available", "suspended"]),
        reason: z.string().optional(),
    }).optional().catch(undefined),
});
const detailSchema = z.object({
    product: z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        species: z.enum(["cat", "dog"]),
        category: z.literal("dry_food"),
    }),
    offers: z.array(offerSchema),
});

export type PublicOffer = z.infer<typeof offerSchema>;
export type PublicEvidence = z.infer<typeof evidence>;
type PublicProductResult =
    | { kind: "found"; detail: z.infer<typeof detailSchema> }
    | { kind: "not-found" }
    | { kind: "unavailable" };

export async function getPublicProduct(
    id: string,
    origin = "https://api.펫.닷컴",
): Promise<PublicProductResult> {
    try {
        const url = new URL(`/api/v1/products/${encodeURIComponent(id)}`, origin);
        const response = await fetch(url, {
            headers: { Accept: "application/json" },
            redirect: "manual",
            cache: "no-store",
            signal: AbortSignal.timeout(5_000),
        });
        if (response.status === 404) return { kind: "not-found" };
        if (!response.ok) return { kind: "unavailable" };

        const detail = detailSchema.safeParse(await response.json());
        if (!detail.success || detail.data.product.id !== id) return { kind: "unavailable" };
        return { kind: "found", detail: detail.data };
    } catch {
        return { kind: "unavailable" };
    }
}

export function purchaseDestination(offer: PublicOffer, endpoint?: string) {
    if (!endpoint || offer.purchase?.status !== "available" || !offer.bagWeight || !offer.bagCount) return;
    try {
        const url = new URL(endpoint);
        const localHttp = url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
        if (!(url.protocol === "https:" || localHttp) || url.username || url.password) return;
        url.searchParams.set("offerId", offer.id);
        return url.href;
    } catch {
        return;
    }
}
