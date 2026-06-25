import { collection, doc, setDoc, getDocs, writeBatch } from "firebase/firestore";
import { db } from "../firebase";
import { UserProfile, Purchase, Consumption, Settlement } from "../types";

export const SAMPLE_USERS: UserProfile[] = [
  {
    id: "admin-sameer-123",
    name: "Sameer Malhotra",
    email: "sameer@brewsplit.io",
    phone: "+91 98765 43210",
    role: "admin",
    profileImage: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
    qrCodeImage: "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=sameer@upi&pn=Sameer%20Malhotra&am=0",
    upiId: "sameer@upi",
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "manager-rahul-456",
    name: "Rahul Sharma",
    email: "rahul@brewsplit.io",
    phone: "+91 99999 88888",
    role: "manager",
    profileImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
    qrCodeImage: "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=rahul@upi&pn=Rahul%20Sharma&am=0",
    upiId: "rahul@upi",
    createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "manager-priya-789",
    name: "Priya Patel",
    email: "priya@brewsplit.io",
    phone: "+91 91234 56789",
    role: "manager",
    profileImage: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80",
    qrCodeImage: "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=priya@upi&pn=Priya%20Patel&am=0",
    upiId: "priya@upi",
    createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "crew-ashu-012",
    name: "Ashutosh Goel",
    email: "ashu@brewsplit.io",
    phone: "+91 90000 11111",
    role: "crew",
    profileImage: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80",
    qrCodeImage: "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=ashu@upi&pn=Ashutosh%20Goel&am=0",
    upiId: "ashu@upi",
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "crew-divya-345",
    name: "Divya Rao",
    email: "divya@brewsplit.io",
    phone: "+91 95555 44444",
    role: "crew",
    profileImage: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80",
    qrCodeImage: "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=divya@upi&pn=Divya%20Rao&am=0",
    upiId: "divya@upi",
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
  }
];

export const SAMPLE_PURCHASES: Purchase[] = [
  {
    id: "p1",
    batchId: "BATCH-B001",
    drinkType: "beer",
    brandName: "Bira 91 Blonde (Cans)",
    purchaseDate: "2026-06-10",
    quantity: 24,
    amountPaid: 3600,
    permitAmount: 300,
    chakhnaAmount: 900,
    totalCost: 4800,
    unitPrice: 200,
    purchasedBy: "manager-rahul-456",
    createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "p2",
    batchId: "BATCH-L002",
    drinkType: "hard_liquor",
    brandName: "Black Label Whiskey (750ml)",
    purchaseDate: "2026-06-12",
    quantity: 2,
    amountPaid: 7200,
    permitAmount: 800,
    chakhnaAmount: 1200,
    totalCost: 9200,
    unitPrice: 4600,
    purchasedBy: "admin-sameer-123",
    createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "p3",
    batchId: "BATCH-B003",
    drinkType: "beer",
    brandName: "Corona Extra",
    purchaseDate: "2026-06-18",
    quantity: 12,
    amountPaid: 2400,
    permitAmount: 200,
    chakhnaAmount: 400,
    totalCost: 3000,
    unitPrice: 250,
    purchasedBy: "manager-priya-789",
    createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "p4",
    batchId: "BATCH-L004",
    drinkType: "hard_liquor",
    brandName: "Hendrick's Gin (700ml)",
    purchaseDate: "2026-06-20",
    quantity: 1,
    amountPaid: 4500,
    permitAmount: 500,
    chakhnaAmount: 800,
    totalCost: 5800,
    unitPrice: 5800,
    purchasedBy: "manager-rahul-456",
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
  }
];

export const SAMPLE_CONSUMPTION: Consumption[] = [
  // BATCH-B001 (Beer) consumed (Unit Price: 200)
  {
    id: "c1",
    userId: "crew-ashu-012",
    batchId: "BATCH-B001",
    quantityConsumed: 4,
    costPerUnit: 200,
    totalCost: 800,
    timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "c2",
    userId: "manager-rahul-456",
    batchId: "BATCH-B001",
    quantityConsumed: 6,
    costPerUnit: 200,
    totalCost: 1200,
    timestamp: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "c3",
    userId: "crew-divya-345",
    batchId: "BATCH-B001",
    quantityConsumed: 3,
    costPerUnit: 200,
    totalCost: 600,
    timestamp: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "c4",
    userId: "admin-sameer-123",
    batchId: "BATCH-B001",
    quantityConsumed: 2,
    costPerUnit: 200,
    totalCost: 400,
    timestamp: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString()
  },
  // BATCH-L002 (Hard Liquor) consumed (Unit Price: 4600 per bottle, e.g. measured in fractional bottles or shots)
  // Let's say we consumed 0.25 bottles (approx 8 standard peg shots of 30ml)
  {
    id: "c5",
    userId: "crew-ashu-012",
    batchId: "BATCH-L002",
    quantityConsumed: 0.2, // 1/5th of a bottle
    costPerUnit: 4600,
    totalCost: 920,
    timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "c6",
    userId: "manager-priya-789",
    batchId: "BATCH-L002",
    quantityConsumed: 0.3,
    costPerUnit: 4600,
    totalCost: 1380,
    timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "c7",
    userId: "admin-sameer-123",
    batchId: "BATCH-L002",
    quantityConsumed: 0.4,
    costPerUnit: 4600,
    totalCost: 1840,
    timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
  },
  // BATCH-B003 (Beer) consumed
  {
    id: "c8",
    userId: "crew-divya-345",
    batchId: "BATCH-B003",
    quantityConsumed: 2,
    costPerUnit: 250,
    totalCost: 500,
    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "c9",
    userId: "crew-ashu-012",
    batchId: "BATCH-B003",
    quantityConsumed: 3,
    costPerUnit: 250,
    totalCost: 750,
    timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  }
];

export const SAMPLE_SETTLEMENTS: Settlement[] = [
  {
    id: "s1",
    fromUser: "crew-ashu-012",
    toUser: "manager-rahul-456",
    amount: 1200,
    status: "pending"
  },
  {
    id: "s2",
    fromUser: "crew-divya-345",
    toUser: "admin-sameer-123",
    amount: 1080,
    status: "paid",
    paymentDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  }
];

export async function seedDatabase() {
  console.log("Seeding Database...");
  
  // Seed Users
  for (const user of SAMPLE_USERS) {
    await setDoc(doc(db, "users", user.id), user);
  }
  
  // Seed Purchases
  for (const p of SAMPLE_PURCHASES) {
    await setDoc(doc(db, "purchases", p.id), p);
  }
  
  // Seed Consumption
  for (const c of SAMPLE_CONSUMPTION) {
    await setDoc(doc(db, "consumption", c.id), c);
  }
  
  // Seed Settlements
  for (const s of SAMPLE_SETTLEMENTS) {
    await setDoc(doc(db, "settlements", s.id), s);
  }
  
  console.log("Database seeded successfully!");
}
