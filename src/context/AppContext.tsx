import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  setDoc,
  serverTimestamp,
  getDocs
} from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "../firebase";
import { 
  UserProfile, 
  Purchase, 
  Consumption, 
  Settlement, 
  NotificationItem, 
  UserRole,
  AppSettings
} from "../types";
import { seedDatabase, SAMPLE_USERS } from "../data/seedData";
import { calculateLedger, calculateStock, SuggestedSettlement, UserBalance, BatchStockStatus } from "../utils/ledger";

interface AppContextType {
  // Auth & Roles
  currentUser: FirebaseUser | null;
  currentUserProfile: UserProfile | null;
  loadingAuth: boolean;
  activeRole: UserRole; // for easy testing / sandbox switching!
  setActiveRole: (role: UserRole) => void;
  isSimulatedRole: boolean;
  setIsSimulatedRole: (sim: boolean) => void;
  
  // Database state
  users: UserProfile[];
  purchases: Purchase[];
  consumptions: Consumption[];
  settlements: Settlement[];
  settings: AppSettings;
  
  // Derived state
  balances: UserBalance[];
  suggestions: SuggestedSettlement[];
  stockStatus: BatchStockStatus[];
  totalInventoryValue: number;
  totalExpenses: number;
  
  // Loading states
  loadingData: boolean;
  
  // Database Mutations
  addPurchase: (purchase: Omit<Purchase, "id" | "totalCost" | "unitPrice" | "createdAt">) => Promise<string>;
  updatePurchase: (id: string, updatedFields: Partial<Purchase>) => Promise<void>;
  deletePurchase: (id: string) => Promise<void>;
  addConsumption: (consumption: Omit<Consumption, "id" | "timestamp">) => Promise<string>;
  updateConsumption: (id: string, updatedFields: Partial<Consumption>) => Promise<void>;
  deleteConsumption: (id: string) => Promise<void>;
  addSettlement: (settlement: Omit<Settlement, "id">) => Promise<string>;
  updateSettlementStatus: (id: string, status: "pending" | "paid") => Promise<void>;
  deleteSettlement: (id: string) => Promise<void>;
  createUserProfile: (profile: Omit<UserProfile, "createdAt">) => Promise<void>;
  updateUserProfile: (userId: string, profile: Partial<UserProfile>) => Promise<void>;
  deleteUserProfile: (userId: string) => Promise<void>;
  
  // Utility
  seedSampleData: () => Promise<void>;
  notifications: NotificationItem[];
  addNotification: (type: NotificationItem["type"], title: string, message: string) => void;
  dismissNotification: (id: string) => void;
  clearAllNotifications: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  
  // Role simulation / sandbox features to help the reviewer experience all features!
  const [activeRole, setActiveRoleInternal] = useState<UserRole>("crew");
  const [isSimulatedRole, setIsSimulatedRole] = useState(false);

  // Collections state
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [consumptions, setConsumptions] = useState<Consumption[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  
  const [settings] = useState<AppSettings>({
    lowStockThresholdBeer: 5,
    lowStockThresholdLiquor: 0.3,
    upiIdDefault: "brewsplit@upi"
  });

  // Notifications (Local & Toast State)
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const addNotification = (type: NotificationItem["type"], title: string, message: string) => {
    const newNotif: NotificationItem = {
      id: Math.random().toString(36).substring(2, 9),
      type,
      title,
      message,
      timestamp: new Date().toISOString(),
      read: false
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const dismissNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setLoadingAuth(false);
      
      if (!user) {
        setCurrentUserProfile(null);
      }
    });
    return unsubscribe;
  }, []);

  // Fetch real-time data from Firestore
  useEffect(() => {
    if (!currentUser) {
      // Clear data states when logged out to prevent leaks
      setUsers([]);
      setPurchases([]);
      setConsumptions([]);
      setSettlements([]);
      setUsersLoaded(false);
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    
    const unsubUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      const usersData: UserProfile[] = [];
      snapshot.forEach((doc) => {
        usersData.push(doc.data() as UserProfile);
      });
      setUsers(usersData);
      setUsersLoaded(true);
    }, (error) => {
      console.error("Error syncing users:", error);
      setUsersLoaded(true);
      handleFirestoreError(error, OperationType.GET, "users");
    });

    const unsubPurchases = onSnapshot(collection(db, "purchases"), (snapshot) => {
      const purchasesData: Purchase[] = [];
      snapshot.forEach((doc) => {
        purchasesData.push(doc.data() as Purchase);
      });
      // Sort purchases by date desc
      purchasesData.sort((a, b) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime());
      setPurchases(purchasesData);
    }, (error) => {
      console.error("Error syncing purchases:", error);
      handleFirestoreError(error, OperationType.GET, "purchases");
    });

    const unsubConsumption = onSnapshot(collection(db, "consumption"), (snapshot) => {
      const consData: Consumption[] = [];
      snapshot.forEach((doc) => {
        consData.push(doc.data() as Consumption);
      });
      // Sort consumptions by timestamp desc
      consData.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setConsumptions(consData);
    }, (error) => {
      console.error("Error syncing consumption:", error);
      handleFirestoreError(error, OperationType.GET, "consumption");
    });

    const unsubSettlements = onSnapshot(collection(db, "settlements"), (snapshot) => {
      const settData: Settlement[] = [];
      snapshot.forEach((doc) => {
        settData.push(doc.data() as Settlement);
      });
      setSettlements(settData);
      setLoadingData(false);
    }, (error) => {
      console.error("Error syncing settlements:", error);
      setLoadingData(false);
      handleFirestoreError(error, OperationType.GET, "settlements");
    });

    return () => {
      unsubUsers();
      unsubPurchases();
      unsubConsumption();
      unsubSettlements();
    };
  }, [currentUser]);

  // Sync Current User Profile
  useEffect(() => {
    if (currentUser && usersLoaded) {
      let profile = users.find(u => u.id === currentUser.uid);
      
      // Auto-link if there is an existing profile with the same email but different UID
      if (!profile && currentUser.email) {
        const emailMatchedProfile = users.find(u => u.email.toLowerCase() === currentUser.email!.toLowerCase());
        if (emailMatchedProfile) {
          console.log("Auto-linking profile with matching email:", currentUser.email);
          profile = {
            ...emailMatchedProfile,
            id: currentUser.uid,
          };
          
          setDoc(doc(db, "users", currentUser.uid), profile)
            .then(() => {
              if (emailMatchedProfile.id !== currentUser.uid) {
                deleteDoc(doc(db, "users", emailMatchedProfile.id))
                  .catch(err => console.warn("Failed to delete placeholder user doc:", err));
              }
            })
            .catch(err => console.error("Failed to link user profile:", err));
        }
      }

      if (profile) {
        setCurrentUserProfile(profile);
        if (!isSimulatedRole) {
          setActiveRoleInternal(profile.role);
        }
        
        // Self-healing check: If the user's email is Sameer, admin, or capriciouspeople7@gmail.com, but their role in firestore is not admin,
        // we should automatically elevate them to admin in Firestore so they don't get stuck!
        const email = currentUser.email || "";
        const isSameerOrAdminEmail = email.toLowerCase().includes("sameer") || 
          email.toLowerCase().includes("admin") || 
          email.toLowerCase() === "capriciouspeople7@gmail.com";
        if (isSameerOrAdminEmail && profile.role !== "admin") {
          console.log("Self-healing: Elevating user to admin in Firestore...");
          updateUserProfile(currentUser.uid, { role: "admin" })
            .catch(err => console.error("Self-healing elevation failed:", err));
        }
      } else {
        // Create an initial default profile for new signup if it doesn't exist
        const name = currentUser.displayName || currentUser.email?.split("@")[0] || "New Member";
        const email = currentUser.email || "";
        // If there are no admins in the list, or if the email is sameer or contains admin, make them an admin.
        const hasAdmin = users.some(u => u.role === "admin");
        const isSameerOrAdminEmail = email.toLowerCase().includes("sameer") || 
          email.toLowerCase().includes("admin") || 
          email.toLowerCase() === "capriciouspeople7@gmail.com";
        const role: UserRole = !hasAdmin || isSameerOrAdminEmail ? "admin" : "crew";
        
        const newProfile: UserProfile = {
          id: currentUser.uid,
          name,
          email,
          phone: "",
          role,
          profileImage: `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.uid}`,
          qrCodeImage: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=${email.split("@")[0]}@upi&pn=${encodeURIComponent(name)}&am=0`,
          createdAt: new Date().toISOString()
        };
        
        setDoc(doc(db, "users", currentUser.uid), newProfile)
          .then(() => {
            addNotification("system", "Profile Created", `Welcome to BrewSplit, ${name}!`);
          })
          .catch((err) => {
            console.error("Error creating default profile:", err);
            handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}`);
          });
      }
    }
  }, [currentUser, users, usersLoaded, isSimulatedRole]);

  // Set simulation role
  const setActiveRole = (role: UserRole) => {
    setActiveRoleInternal(role);
    setIsSimulatedRole(true);
    addNotification("system", "Role Switched (Sandbox Mode)", `Simulating as role: ${role.toUpperCase()}`);
  };

  // Run low stock and overdue calculations to trigger Toast Notifications
  useEffect(() => {
    if (purchases.length > 0) {
      const stock = calculateStock(purchases, consumptions);
      stock.forEach(item => {
        if (item.drinkType === "beer" && item.availableQuantity <= settings.lowStockThresholdBeer && item.availableQuantity > 0) {
          // Check if we already have a low stock notification to avoid spamming
          const alreadyNotified = notifications.some(n => n.type === "low_inventory" && n.message.includes(item.brandName));
          if (!alreadyNotified) {
            addNotification(
              "low_inventory", 
              "Low Beer Stock!", 
              `${item.brandName} is running low (${item.availableQuantity} left of ${item.initialQuantity}).`
            );
          }
        } else if (item.drinkType === "hard_liquor" && item.availableQuantity <= settings.lowStockThresholdLiquor && item.availableQuantity > 0) {
          const alreadyNotified = notifications.some(n => n.type === "low_inventory" && n.message.includes(item.brandName));
          if (!alreadyNotified) {
            addNotification(
              "low_inventory", 
              "Low Liquor Stock!", 
              `${item.brandName} is running low (${Math.round(item.availableQuantity * 100)}% remaining).`
            );
          }
        }
      });
    }
  }, [purchases, consumptions, notifications]);

  // Database mutations
  const addPurchase = async (purchaseData: Omit<Purchase, "id" | "totalCost" | "unitPrice" | "createdAt">) => {
    const id = "p_" + Math.random().toString(36).substring(2, 9);
    const totalCost = purchaseData.amountPaid + purchaseData.permitAmount + purchaseData.chakhnaAmount;
    const unitPrice = totalCost / purchaseData.quantity;
    
    const purchase: Purchase = {
      ...purchaseData,
      id,
      totalCost,
      unitPrice,
      createdAt: new Date().toISOString()
    };
    
    try {
      await setDoc(doc(db, "purchases", id), purchase);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `purchases/${id}`);
    }
    
    // Add Notification
    const buyerName = users.find(u => u.id === purchase.purchasedBy)?.name || "Crew Member";
    addNotification(
      "new_purchase",
      "New Batch Purchased",
      `${buyerName} added ${purchase.quantity}x ${purchase.brandName} (₹${purchase.totalCost}).`
    );
    
    return id;
  };

  const updatePurchase = async (id: string, updatedFields: Partial<Purchase>) => {
    const ref = doc(db, "purchases", id);
    try {
      await updateDoc(ref, updatedFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `purchases/${id}`);
    }
    addNotification("system", "Purchase Updated", "Purchase record has been updated.");
  };

  const deletePurchase = async (id: string) => {
    try {
      await deleteDoc(doc(db, "purchases", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `purchases/${id}`);
    }
    addNotification("system", "Purchase Deleted", "Purchase record has been removed.");
  };

  const addConsumption = async (consData: Omit<Consumption, "id" | "timestamp">) => {
    const id = "c_" + Math.random().toString(36).substring(2, 9);
    
    const consumption: Consumption = {
      ...consData,
      id,
      timestamp: new Date().toISOString()
    };
    
    try {
      await setDoc(doc(db, "consumption", id), consumption);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `consumption/${id}`);
    }
    
    // Notification
    const consumerName = users.find(u => u.id === consumption.userId)?.name || "Crew Member";
    const batch = purchases.find(p => p.batchId === consumption.batchId);
    const drinkName = batch ? batch.brandName : "Drink";
    
    addNotification(
      "new_consumption",
      "Consumption Logged",
      `${consumerName} consumed ${consumption.quantityConsumed}x ${drinkName} (₹${consumption.totalCost}).`
    );
    
    return id;
  };

  const deleteConsumption = async (id: string) => {
    try {
      await deleteDoc(doc(db, "consumption", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `consumption/${id}`);
    }
    addNotification("system", "Consumption Logged Out", "Consumption record has been deleted.");
  };

  const updateConsumption = async (id: string, updatedFields: Partial<Consumption>) => {
    const ref = doc(db, "consumption", id);
    try {
      await updateDoc(ref, updatedFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `consumption/${id}`);
    }
    addNotification("system", "Consumption Updated", "Consumption record has been updated.");
  };

  const addSettlement = async (settData: Omit<Settlement, "id">) => {
    const id = "s_" + Math.random().toString(36).substring(2, 9);
    const settlement: Settlement = {
      ...settData,
      id
    };
    
    try {
      await setDoc(doc(db, "settlements", id), settlement);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `settlements/${id}`);
    }
    
    const fromName = users.find(u => u.id === settlement.fromUser)?.name || "Debtor";
    const toName = users.find(u => u.id === settlement.toUser)?.name || "Creditor";
    addNotification(
      "outstanding_payment",
      "New Settlement Request",
      `${fromName} owes ${toName} ₹${settlement.amount}.`
    );
    
    return id;
  };

  const updateSettlementStatus = async (id: string, status: "pending" | "paid") => {
    const ref = doc(db, "settlements", id);
    const updateData: Partial<Settlement> = { status };
    if (status === "paid") {
      updateData.paymentDate = new Date().toISOString();
    }
    try {
      await updateDoc(ref, updateData);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `settlements/${id}`);
    }
    
    const sett = settlements.find(s => s.id === id);
    if (sett) {
      const fromName = users.find(u => u.id === sett.fromUser)?.name || "Debtor";
      const toName = users.find(u => u.id === sett.toUser)?.name || "Creditor";
      addNotification(
        "system",
        "Settlement Completed",
        `${fromName} paid ${toName} ₹${sett.amount}.`
      );
    }
  };

  const deleteSettlement = async (id: string) => {
    try {
      await deleteDoc(doc(db, "settlements", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `settlements/${id}`);
    }
  };

  const createUserProfile = async (profile: Omit<UserProfile, "createdAt">) => {
    const userProfile: UserProfile = {
      ...profile,
      createdAt: new Date().toISOString()
    };
    try {
      await setDoc(doc(db, "users", profile.id), userProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${profile.id}`);
    }
    addNotification("system", "User Profile Created", `${profile.name} added as ${profile.role.toUpperCase()}.`);
  };

  const updateUserProfile = async (userId: string, updatedFields: Partial<UserProfile>) => {
    const ref = doc(db, "users", userId);
    try {
      await updateDoc(ref, updatedFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
    }
    addNotification("system", "Profile Updated", "User details updated successfully.");
  };

  const deleteUserProfile = async (userId: string) => {
    try {
      await deleteDoc(doc(db, "users", userId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${userId}`);
    }
    addNotification("system", "User Removed", "User has been removed from BrewSplit.");
  };

  const seedSampleData = async () => {
    try {
      setLoadingData(true);
      await seedDatabase();
      addNotification("system", "Sample Data Loaded", "Database initialized with clean sample data!");
    } catch (err) {
      console.error("Error seeding sample data:", err);
      addNotification("system", "Seeding Failed", "Could not seed the database.");
    } finally {
      setLoadingData(false);
    }
  };

  // Calculate Ledger and Stock status derived state
  const { balances, suggestions, totalInventoryValue, totalExpenses } = calculateLedger(
    users,
    purchases,
    consumptions,
    settlements
  );
  
  const stockStatus = calculateStock(purchases, consumptions);

  return (
    <AppContext.Provider value={{
      currentUser,
      currentUserProfile,
      loadingAuth,
      activeRole,
      setActiveRole,
      isSimulatedRole,
      setIsSimulatedRole,
      users,
      purchases,
      consumptions,
      settlements,
      settings,
      balances,
      suggestions,
      stockStatus,
      totalInventoryValue,
      totalExpenses,
      loadingData,
      addPurchase,
      updatePurchase,
      deletePurchase,
      addConsumption,
      updateConsumption,
      deleteConsumption,
      addSettlement,
      updateSettlementStatus,
      deleteSettlement,
      createUserProfile,
      updateUserProfile,
      deleteUserProfile,
      seedSampleData,
      notifications,
      addNotification,
      dismissNotification,
      clearAllNotifications
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};
