import { UserProfile, Purchase, Consumption, Settlement } from "../types";

export interface UserBalance {
  user: UserProfile;
  totalPaid: number;
  totalConsumed: number;
  netBalance: number; // positive = creditor, negative = debtor
}

export interface SuggestedSettlement {
  fromUser: UserProfile;
  toUser: UserProfile;
  amount: number;
}

/**
 * Calculates the current financial state of all users and suggests minimal settlements.
 */
export function calculateLedger(
  users: UserProfile[],
  purchases: Purchase[],
  consumptions: Consumption[],
  settlements: Settlement[] = []
): {
  balances: UserBalance[];
  suggestions: SuggestedSettlement[];
  totalInventoryValue: number;
  totalExpenses: number;
} {
  const balances: UserBalance[] = [];
  
  // Calculate total paid and total consumed per user
  const paidMap: Record<string, number> = {};
  const consumedMap: Record<string, number> = {};
  
  // Initialize maps
  users.forEach(u => {
    paidMap[u.id] = 0;
    consumedMap[u.id] = 0;
  });
  
  // Sum purchases
  purchases.forEach(p => {
    if (paidMap[p.purchasedBy] !== undefined) {
      paidMap[p.purchasedBy] += p.totalCost;
    } else {
      paidMap[p.purchasedBy] = p.totalCost;
    }
  });
  
  // Sum consumption
  consumptions.forEach(c => {
    if (consumedMap[c.userId] !== undefined) {
      consumedMap[c.userId] += c.totalCost;
    } else {
      consumedMap[c.userId] = c.totalCost;
    }
  });

  // Calculate direct pairwise debts based on batch consumption
  // directDebts[fromUserId][toUserId] = amount fromUserId owes toUserId
  const directDebts: Record<string, Record<string, number>> = {};
  users.forEach(u1 => {
    directDebts[u1.id] = {};
    users.forEach(u2 => {
      directDebts[u1.id][u2.id] = 0;
    });
  });

  // Map batchId to purchaserUserId
  const batchPurchaserMap: Record<string, string> = {};
  purchases.forEach(p => {
    batchPurchaserMap[p.batchId] = p.purchasedBy;
  });

  // Populate direct debts from consumption where consumer !== purchaser
  consumptions.forEach(c => {
    const purchaserId = batchPurchaserMap[c.batchId];
    if (purchaserId && purchaserId !== c.userId) {
      directDebts[c.userId][purchaserId] += c.totalCost;
    }
  });

  // Factor in paid and pending settlements
  settlements.forEach(s => {
    if (s.status === "paid" || s.status === "pending") {
      // s.fromUser paid/promised s.toUser, reducing s.fromUser's debt to s.toUser
      if (directDebts[s.fromUser] && directDebts[s.fromUser][s.toUser] !== undefined) {
        directDebts[s.fromUser][s.toUser] -= s.amount;
      }
    }
  });

  // Generate suggested settlements by netting pairwise debts
  const suggestions: SuggestedSettlement[] = [];
  
  for (let i = 0; i < users.length; i++) {
    for (let j = i + 1; j < users.length; j++) {
      const u1 = users[i];
      const u2 = users[j];

      const u1OwesU2 = directDebts[u1.id][u2.id] || 0;
      const u2OwesU1 = directDebts[u2.id][u1.id] || 0;

      const netOwed = u1OwesU2 - u2OwesU1;

      if (netOwed > 0.1) {
        suggestions.push({
          fromUser: u1,
          toUser: u2,
          amount: Math.round(netOwed * 100) / 100
        });
      } else if (netOwed < -0.1) {
        suggestions.push({
          fromUser: u2,
          toUser: u1,
          amount: Math.round(Math.abs(netOwed) * 100) / 100
        });
      }
    }
  }

  // Calculate net balances for each user based on suggested outstanding debts/credits
  const netBalanceMap: Record<string, number> = {};
  users.forEach(u => {
    netBalanceMap[u.id] = 0;
  });

  suggestions.forEach(s => {
    netBalanceMap[s.fromUser.id] -= s.amount;
    netBalanceMap[s.toUser.id] += s.amount;
  });
  
  // Compile balances
  users.forEach(user => {
    const totalPaid = paidMap[user.id] || 0;
    const totalConsumed = consumedMap[user.id] || 0;
    const netBalance = netBalanceMap[user.id] || 0;
    
    balances.push({
      user,
      totalPaid,
      totalConsumed,
      netBalance
    });
  });
  
  const totalExpenses = purchases.reduce((sum, p) => sum + p.totalCost, 0);
  const totalConsumedValue = consumptions.reduce((sum, c) => sum + c.totalCost, 0);
  const totalInventoryValue = Math.max(0, totalExpenses - totalConsumedValue);
  
  return {
    balances,
    suggestions,
    totalInventoryValue,
    totalExpenses
  };
}

/**
 * Calculates stock status for each batch
 */
export interface BatchStockStatus {
  batchId: string;
  brandName: string;
  drinkType: "beer" | "hard_liquor" | "other";
  initialQuantity: number;
  consumedQuantity: number;
  availableQuantity: number;
  unitPrice: number;
  totalCost: number;
}

export function calculateStock(purchases: Purchase[], consumptions: Consumption[]): BatchStockStatus[] {
  const stockMap: Record<string, BatchStockStatus> = {};
  
  purchases.forEach(p => {
    stockMap[p.batchId] = {
      batchId: p.batchId,
      brandName: p.brandName,
      drinkType: p.drinkType,
      initialQuantity: p.quantity,
      consumedQuantity: 0,
      availableQuantity: p.quantity,
      unitPrice: p.unitPrice,
      totalCost: p.totalCost
    };
  });
  
  consumptions.forEach(c => {
    if (stockMap[c.batchId]) {
      stockMap[c.batchId].consumedQuantity += c.quantityConsumed;
      stockMap[c.batchId].availableQuantity = Math.max(
        0,
        stockMap[c.batchId].initialQuantity - stockMap[c.batchId].consumedQuantity
      );
    }
  });
  
  return Object.values(stockMap);
}
