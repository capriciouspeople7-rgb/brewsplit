import React, { useState } from "react";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, signInAnonymously, signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { useApp } from "../context/AppContext";
import { Beer, Mail, Lock, User, Phone, Shield, ArrowRight, Loader2, Globe } from "lucide-react";
import { UserRole } from "../types";

export const LoginView: React.FC = () => {
  const { addNotification, users } = useApp();
  const [loading, setLoading] = useState(false);
  
  // Fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");
    setLoading(true);

    try {
      const trimmedEmail = email.trim();
      
      // Check if user has an assigned password in Firestore
      const matchedProfile = users.find(u => u.email.toLowerCase().trim() === trimmedEmail.toLowerCase());
      if (matchedProfile && matchedProfile.password && matchedProfile.password === password) {
        try {
          // Register the user on-the-fly with the admin set password in Firebase Auth!
          const userCredential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
          const user = userCredential.user;
          await updateProfile(user, { displayName: matchedProfile.name });
          
          // Link newly created auth UID to user profile in Firestore, removing password field from DB for security!
          await setDoc(doc(db, "users", user.uid), {
            ...matchedProfile,
            id: user.uid,
            password: "",
            updatedAt: new Date().toISOString()
          });
          
          // Clean up the temporary ID document in Firestore
          if (matchedProfile.id !== user.uid) {
            try {
              await deleteDoc(doc(db, "users", matchedProfile.id));
            } catch (delErr) {
              console.warn("Could not clean up placeholder profile document:", delErr);
            }
          }
          
          addNotification("system", "Account Activated", `Welcome to BrewSplit, ${matchedProfile.name}!`);
          setLoading(false);
          return;
        } catch (regErr: any) {
          if (regErr.code === "auth/email-already-in-use") {
            // Already created in Firebase auth, so just log in!
            const credential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
            addNotification("system", "Sign In Successful", `Welcome back, ${credential.user.displayName || matchedProfile.name}!`);
            setLoading(false);
            return;
          } else {
            throw regErr;
          }
        }
      }

      // Standard email/password Sign In fallback
      const credential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      addNotification("system", "Sign In Successful", `Welcome back, ${credential.user.displayName || "User"}!`);
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/operation-not-allowed") {
        setError(
          "Email/Password sign-in is currently disabled in your Firebase project. To enable it: \n\n" +
          "1. Go to Firebase Console > Authentication > Sign-in method.\n" +
          "2. Click 'Add new provider' and choose 'Email/Password'.\n" +
          "3. Toggle 'Enable' and click Save.\n\n" +
          "Alternatively, you can test the application immediately using the 1-Click Sandbox profiles below (which will use anonymous sessions as a backup)."
        );
      } else if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        setError("Invalid email or password. Only administrators can add new crew users.");
      } else {
        setError(err.message || "Authentication failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setInfoMessage("");
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const credential = await signInWithPopup(auth, provider);
      const user = credential.user;
      
      const userEmail = user.email || "";
      const existingProfile = users.find(u => u.email.toLowerCase() === userEmail.toLowerCase());
      
      if (existingProfile) {
        // Link the Google Auth user's real UID to the admin-created crew profile
        await setDoc(doc(db, "users", user.uid), {
          ...existingProfile,
          id: user.uid,
          updatedAt: new Date().toISOString()
        });
        
        // Clean up the placeholder if ID was different
        if (existingProfile.id !== user.uid) {
          try {
            await deleteDoc(doc(db, "users", existingProfile.id));
          } catch (delErr) {
            console.warn("Could not clean up placeholder profile document:", delErr);
          }
        }
        
        addNotification("system", "Google Sign In Successful", `Logged in as ${existingProfile.name}!`);
      } else {
        // Forbid anyone from self-registering! Only admin can pre-add users to the crew list.
        await auth.signOut();
        setError(`Access Denied: The email ${userEmail} has not been registered by an administrator. Please contact your Admin.`);
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/operation-not-allowed") {
        setError(
          "Google Sign-In is not enabled on your Firebase project. To enable it: \n\n" +
          "1. Go to Firebase Console > Authentication > Sign-in method.\n" +
          "2. Click 'Add new provider' and choose 'Google'.\n" +
          "3. Toggle 'Enable', specify your support email, and save."
        );
      } else {
        setError(err.message || "Google Sign-In failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Instant demo access using real accounts.
  // Falls back gracefully to Anonymous Auth + Profile Mocking if Email/Password is disabled, 
  // ensuring the sandbox environment remains 100% testable!
  const handleQuickLogin = async (preset: { email: string; name: string; role: UserRole; phone: string }) => {
    setError("");
    setInfoMessage("");
    setLoading(true);
    const demoPassword = "brewsplit123";
    
    try {
      // First try real Email/Password
      await signInWithEmailAndPassword(auth, preset.email, demoPassword);
      addNotification("system", "Demo Sign In Successful", `Logged in as ${preset.name} (${preset.role.toUpperCase()})`);
    } catch (err: any) {
      if (err.code === "auth/operation-not-allowed") {
        console.warn("Email/Password provider is disabled. Falling back to Anonymous Auth sandbox...");
        try {
          const userCredential = await signInAnonymously(auth);
          const user = userCredential.user;
          await updateProfile(user, { displayName: preset.name });
          
          const profileImage = `https://images.unsplash.com/photo-${preset.role === "admin" ? "1534528741775-53994a69daeb" : preset.role === "manager" ? "1507003211169-0a1dd7228f2d" : "1500648767791-00dcc994a43e"}?auto=format&fit=crop&w=200&q=80`;
          const qrCodeImage = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=${preset.email.split("@")[0]}@upi&pn=${encodeURIComponent(preset.name)}&am=0`;
          
          await setDoc(doc(db, "users", user.uid), {
            id: user.uid,
            name: preset.name,
            email: preset.email,
            phone: preset.phone,
            role: preset.role,
            profileImage,
            qrCodeImage,
            createdAt: new Date().toISOString()
          });
          
          addNotification("system", "Sandbox Access Activated", `Logged in anonymously as ${preset.name} (${preset.role.toUpperCase()})`);
        } catch (anonErr: any) {
          setError(
            "Firebase Auth is not fully configured. To log in:\n\n" +
            "1. Open your Firebase Console\n" +
            "2. Under Authentication > Sign-in method, click 'Add new provider'\n" +
            "3. Enable BOTH 'Email/Password' and 'Anonymous' providers.\n\n" +
            "Error: " + anonErr.message
          );
        }
      } else if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, preset.email, demoPassword);
          const user = userCredential.user;
          await updateProfile(user, { displayName: preset.name });
          
          const profileImage = `https://images.unsplash.com/photo-${preset.role === "admin" ? "1534528741775-53994a69daeb" : preset.role === "manager" ? "1507003211169-0a1dd7228f2d" : "1500648767791-00dcc994a43e"}?auto=format&fit=crop&w=200&q=80`;
          const qrCodeImage = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=${preset.email.split("@")[0]}@upi&pn=${encodeURIComponent(preset.name)}&am=0`;
          
          await setDoc(doc(db, "users", user.uid), {
            id: user.uid,
            name: preset.name,
            email: preset.email,
            phone: preset.phone,
            role: preset.role,
            profileImage,
            qrCodeImage,
            createdAt: new Date().toISOString()
          });
          
          addNotification("system", "Demo Account Set Up", `Created and logged in as ${preset.name}!`);
        } catch (signupErr: any) {
          if (signupErr.code === "auth/operation-not-allowed") {
            try {
              const userCredential = await signInAnonymously(auth);
              const user = userCredential.user;
              await updateProfile(user, { displayName: preset.name });
              
              const profileImage = `https://images.unsplash.com/photo-${preset.role === "admin" ? "1534528741775-53994a69daeb" : preset.role === "manager" ? "1507003211169-0a1dd7228f2d" : "1500648767791-00dcc994a43e"}?auto=format&fit=crop&w=200&q=80`;
              const qrCodeImage = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=${preset.email.split("@")[0]}@upi&pn=${encodeURIComponent(preset.name)}&am=0`;
              
              await setDoc(doc(db, "users", user.uid), {
                id: user.uid,
                name: preset.name,
                email: preset.email,
                phone: preset.phone,
                role: preset.role,
                profileImage,
                qrCodeImage,
                createdAt: new Date().toISOString()
              });
              
              addNotification("system", "Sandbox Access Activated", `Logged in anonymously as ${preset.name} (${preset.role.toUpperCase()})`);
            } catch (anonErr: any) {
              setError("Email/Password provider is disabled in Firebase console. Please enable it under Authentication > Sign-in method.");
            }
          } else {
            setError("Failed to initialize demo account: " + signupErr.message);
          }
        }
      } else {
        setError(err.message || "Failed to log in.");
      }
    } finally {
      setLoading(false);
    }
  };

  const PRESETS = [
    { name: "Sameer Malhotra", email: "sameer@brewsplit.io", role: "admin" as UserRole, phone: "+91 98765 43210" },
    { name: "Rahul Sharma", email: "rahul@brewsplit.io", role: "manager" as UserRole, phone: "+91 99999 88888" },
    { name: "Ashutosh Goel", email: "ashu@brewsplit.io", role: "crew" as UserRole, phone: "+91 90000 11111" }
  ];

  return (
    <div id="login-root" className="min-h-screen bg-[#020617] text-slate-100 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Decorative Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 left-1/3 w-80 h-80 bg-violet-600/10 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-600 shadow-lg shadow-amber-500/20 border border-amber-400/20 mb-2">
            <Beer className="h-9 w-9 text-slate-950 font-bold" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-amber-400 via-amber-200 to-amber-400 bg-clip-text text-transparent">
            BrewSplit
          </h1>
          <p className="text-slate-400 text-sm font-medium tracking-wide">
            Inventory, Crew & Consumption Tracker
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-[#0F172A]/80 border border-slate-800/80 rounded-3xl p-8 backdrop-blur-xl shadow-2xl relative">
          <h2 className="text-xl font-bold text-slate-100 mb-6 text-center">
            Access Console
          </h2>

          {error && (
            <div className="mb-4 p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs font-medium leading-relaxed whitespace-pre-line">
              {error}
            </div>
          )}

          {infoMessage && (
            <div className="mb-4 p-4 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl text-xs font-medium leading-relaxed whitespace-pre-line">
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {/* Email */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@brewsplit.io"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-3 pl-11 pr-4 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500/50 transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-3 pl-11 pr-4 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500/50 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold py-3 px-4 rounded-xl shadow-lg shadow-amber-500/10 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  Access Dashboard
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Social / Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-800"></span>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[#111827] px-2 text-slate-500 font-bold">Or sign in with</span>
            </div>
          </div>

          {/* Google Sign In Button */}
          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-slate-200 font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2.5 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
          >
            <Globe className="h-4.5 w-4.5 text-amber-500 animate-pulse" />
            Google Workspace Account
          </button>
        </div>
      </div>
    </div>
  );
};
