export type Product = {
    id: string;
    name: string;
    species: "cat" | "dog";
    grams: number;
};
export const products: Product[] = [
    { id: "cat-1", name: "가상 고양이 사료", species: "cat", grams: 500 },
    { id: "dog-1", name: "가상 강아지 사료", species: "dog", grams: 1000 }
];
