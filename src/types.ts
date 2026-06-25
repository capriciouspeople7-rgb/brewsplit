export type UserRole = "admin" | "manager" | "crew";

export interface UserProfile {
  id: string; // matches auth UID
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  profileImage: string;
  qrCodeImage: string; // base64 or URL
  upiId?: string; // Dedicated UPI ID added by Admin
  password?: string; // Optional password assigned by Admin
  createdAt: string;
}

export interface Purchase {
  id: string;
  batchId: string;
  drinkType: "beer" | "hard_liquor" | "other";
  brandName: string;
  purchaseDate: string; // YYYY-MM-DD
  quantity: number; // number of bottles/cans
  amountPaid: number; // base bill
  permitAmount: number;
  chakhnaAmount: number;
  totalCost: number; // amountPaid + permitAmount + chakhnaAmount
  unitPrice: number; // totalCost / quantity
  purchasedBy: string; // UserProfile ID
  createdAt: string;
}

export interface Consumption {
  id: string;
  userId: string; // UserProfile ID
  batchId: string; // Purchase batchId
  quantityConsumed: number;
  costPerUnit: number;
  totalCost: number; // quantityConsumed * costPerUnit
  timestamp: string;
}

export interface Settlement {
  id: string;
  fromUser: string; // UserProfile ID (Debtor)
  toUser: string; // UserProfile ID (Creditor)
  amount: number;
  status: "pending" | "paid";
  paymentDate?: string;
}

export interface NotificationItem {
  id: string;
  type: "low_inventory" | "outstanding_payment" | "new_purchase" | "new_consumption" | "system";
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface AppSettings {
  lowStockThresholdBeer: number;
  lowStockThresholdLiquor: number;
  upiIdDefault: string;
}
