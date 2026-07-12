export type Product = {
  id: number;
  name: string;
  price: number;
  image: string;
}

export const products: Product[] = [
  {
    id: 1,
    name: "Siomay",
    price: 18000,
    image: "/images/siomay.jpg"
  },
  {
    id: 2,
    name: "Hakau",
    price: 22000,
    image: "/images/hakau.jpg"
  }
];