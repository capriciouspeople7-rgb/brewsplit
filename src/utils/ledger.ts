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
  
  // Compile balances
  users.forEach(user => {
    const totalPaid = paidMap[user.id] || 0;
    const totalConsumed = consumedMap[user.id] || 0;
    const netBalance = totalPaid - totalConsumed;
    
    balances.push({
      user,
      totalPaid,
      totalConsumed,
      netBalance
    });
  });

  // Adjust netBalance based on paid (cleared) settlements
  settlements.forEach(s => {
    if (s.status === "paid") {
      const fromBal = balances.find(b => b.user.id === s.fromUser);
      if (fromBal) {
        fromBal.netBalance += s.amount;
      }
      const toBal = balances.find(b => b.user.id === s.toUser);
      if (toBal) {
        toBal.netBalance -= s.amount;
      }
    }
  });
  
  // Generate settlement suggestions (Who owes Whom)
  // We use a classic greedy algorithm to settle balances.
  // Creditors (balance > 0) will receive money.
  // Debtors (balance < 0) will pay money.
  const creditors = balances
    .filter(b => b.netBalance > 0.1)
    .map(b => ({ userId: b.user.id, balance: b.netBalance, user: b.user }))
    .sort((a, b) => b.balance - a.balance); // sort descending
    
  const debtors = balances
    .filter(b => b.netBalance < -0.1)
    .map(b => ({ userId: b.user.id, balance: Math.abs(b.netBalance), user: b.user }))
    .sort((a, b) => b.balance - a.balance); // sort descending
    
  const suggestions: SuggestedSettlement[] = [];
  
  let cIdx = 0;
  let dIdx = 0;
  
  // Clone balances for tracking
  const cTemp = creditors.map(c => ({ ...c }));
  const dTemp = debtors.map(d => ({ ...d }));
  
  while (cIdx < cTemp.length && dIdx < dTemp.length) {
    const creditor = cTemp[cIdx];
    const debtor = dTemp[dIdx];
    
    const settleAmount = Math.min(creditor.balance, debtor.balance);
    
    if (settleAmount > 0.1) {
      suggestions.push({
        fromUser: debtor.user,
        toUser: creditor.user,
        amount: Math.round(settleAmount * 100) / 100
      });
      
      creditor.balance -= settleAmount;
      debtor.balance -= settleAmount;
    }
    
    if (creditor.balance < 0.1) {
      cIdx++;
    }
    if (debtor.balance < 0.1) {
      dIdx++;
    }
  }
  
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
