export type CustomerDetails = {
  name: string;
  phone: string;
  notes: string;
};

export type CreatedOrder = {
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
};
