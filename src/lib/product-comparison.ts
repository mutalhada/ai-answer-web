import type { PublicEvidence, PublicOffer } from "./public-products";

type ComparisonValue = {
    value?: number;
    display: string;
    evidence: PublicEvidence[];
    missing?: string;
};

function proof(...items: (PublicEvidence | undefined)[]) {
    return items.filter((item): item is PublicEvidence => item !== undefined);
}

export function compareOffer(offer: PublicOffer) {
    const weight = offer.bagWeight?.value;
    const count = offer.bagCount;
    const total = weight === undefined || count === undefined ? undefined : offer.totalWeight?.value;
    const totalHold = count === undefined ? "판매 수량 미확인"
        : weight === undefined ? "한 봉지 무게 미확인" : "묶음 총중량 미확인";
    return {
        weight: {
            value: weight,
            display: weight === undefined ? "미확인" : `${weight}kg`,
            evidence: weight === undefined ? [] : proof(offer.evidence.bagWeight),
            missing: "한 봉지 무게 미확인",
        },
        count: {
            value: count,
            display: count === undefined ? "미확인" : `${count}봉`,
            evidence: count === undefined ? [] : proof(offer.evidence.bagCount),
            missing: "판매 수량 미확인",
        },
        total: {
            value: total,
            display: total === undefined ? `계산 보류 · ${totalHold}` : `${total}kg (${weight}kg × ${count}봉)`,
            evidence: total === undefined ? [] : proof(offer.evidence.bagWeight, offer.evidence.bagCount),
            missing: totalHold,
        },
    } satisfies Record<string, ComparisonValue>;
}

const comparisonRows = [
    { key: "weight", label: "한 봉지 무게", condition: "한 봉지씩 개봉할 때 양이 적은 쪽", prefer: "lower" },
    { key: "count", label: "판매 수량", condition: "받는 봉지 수가 적은 쪽", prefer: "lower" },
    { key: "total", label: "묶음 총중량", condition: "묶음 총중량이 큰 쪽", prefer: "higher" },
] as const;

export function compareProducts(
    left: { name: string; offer: PublicOffer },
    right: { name: string; offer: PublicOffer },
) {
    const first = compareOffer(left.offer);
    const second = compareOffer(right.offer);

    return comparisonRows.map(({ key, label, condition, prefer }) => {
        const a = first[key];
        const b = second[key];
        let judgment = "판단 보류";
        if (a.value !== undefined && b.value !== undefined) {
            if (a.value === b.value) {
                judgment = "이 조건에서는 두 상품이 같아요.";
            } else {
                const winner = (prefer === "lower" ? a.value < b.value : a.value > b.value) ? left : right;
                judgment = `이 조건에 맞는 상품은 ${winner.name}입니다.`;
            }
        }
        return { key, label, condition, judgment, cells: [a, b] as const };
    });
}
