"use client";

import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    User
} from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { createUserProfile, getUserProfile } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";

export default function LoginPage() {
    const router = useRouter();
    const { addToast } = useToast();
    const [loading, setLoading] = useState(false);
    const [isSignUp, setIsSignUp] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [role, setRole] = useState<"user" | "provider">("user");

    // State for Google Sign Up completion
    const [pendingGoogleUser, setPendingGoogleUser] = useState<User | null>(null);

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (isSignUp && password.length < 6) {
                throw new Error("Password must be at least 6 characters");
            }

            let userCredential;
            if (isSignUp) {
                userCredential = await createUserWithEmailAndPassword(auth, email, password);
                await createUserProfile(userCredential.user, role, email.split("@")[0], phoneNumber);
                // Clear any previous user's tokens to prevent false positives
                localStorage.removeItem("encounterTokens");
                addToast("Account created successfully!", "success");
            } else {
                userCredential = await signInWithEmailAndPassword(auth, email, password);
                // Check if profile exists, if not (legacy user), create it
                const profile = await getUserProfile(userCredential.user.uid);
                if (!profile) {
                    await createUserProfile(userCredential.user, role, email.split("@")[0], phoneNumber || "Not Provided");
                }
                // Clear any previous user's tokens to prevent false positives
                localStorage.removeItem("encounterTokens");

                // Restore tokens from Firestore (Persistence Fix)
                try {
                    const targetRole = profile ? profile.role : role;
                    const constraints = [
                        where(targetRole === "user" ? "userId" : "providerId", "==", userCredential.user.uid)
                    ];

                    // Providers only get tokens when they accept a job
                    if (targetRole === "provider") {
                        constraints.push(where("status", "==", "accepted"));
                    }

                    const q = query(collection(db, "bookings"), ...constraints);

                    const snapshot = await getDocs(q);

                    const encryptedTokens: string[] = [];
                    snapshot.forEach(doc => {
                        const data = doc.data();
                        if (data.encounterTokenEncrypted) {
                            encryptedTokens.push(data.encounterTokenEncrypted);
                        }
                    });

                    if (encryptedTokens.length > 0) {
                        const tokenPromises = encryptedTokens.map(async (encToken) => {
                            try {
                                const res = await fetch("/api/retrieveToken", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ encryptedToken: encToken })
                                });
                                if (res.ok) {
                                    const data = await res.json();
                                    return data.token;
                                }
                            } catch (e) {
                                console.error("Failed to recover token", e);
                            }
                            return null;
                        });

                        const tokens = await Promise.all(tokenPromises);
                        const validTokens = tokens.filter(t => t !== null) as string[];

                        if (validTokens.length > 0) {
                            localStorage.setItem("encounterTokens", JSON.stringify(validTokens));
                            console.log("Restored tokens:", validTokens.length);
                        }
                    }
                } catch (restoreError) {
                    console.error("Error restoring tokens:", restoreError);
                }

                addToast("Welcome back!", "success");
            }
            router.push(`/${role}/home`);
        } catch (e: any) {
            console.error(e);
            let msg = e.message;
            if (e.code === "auth/invalid-credential") msg = "Invalid email or password.";
            if (e.code === "auth/email-already-in-use") msg = "Email already in use.";
            addToast(msg, "error");
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setLoading(true);
        try {
            const provider = new GoogleAuthProvider();
            const result = await signInWithPopup(auth, provider);

            // Check if profile exists
            const profile = await getUserProfile(result.user.uid);

            if (profile) {
                // User exists, redirect
                addToast("Welcome back!", "success");
                router.push(`/${profile.role}/home`);
            } else {
                // New user! Ask for phone number
                setPendingGoogleUser(result.user);
                setLoading(false); // Stop loading to show form
                addToast("Please complete your profile.", "info");
            }
        } catch (e: any) {
            console.error(e);
            addToast(e.message, "error");
            setLoading(false);
        }
    };

    const completeGoogleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!pendingGoogleUser) return;
        setLoading(true);
        try {
            await createUserProfile(pendingGoogleUser, role, pendingGoogleUser.displayName || "Google User", phoneNumber);
            addToast("Profile completed!", "success");
            router.push(`/${role}/home`);
        } catch (e: any) {
            console.error(e);
            addToast(e.message, "error");
        } finally {
            setLoading(false);
        }
    };

    if (pendingGoogleUser) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900">
                <div className="bg-white p-8 rounded-2xl max-w-md w-full border border-slate-200 shadow-xl">
                    <h2 className="text-2xl font-bold mb-4 text-teal-700">Complete Your Profile</h2>
                    <p className="text-slate-600 mb-6">Please provide your phone number to finish setting up your account. This is required for contact tracing.</p>

                    <form onSubmit={completeGoogleSignUp} className="space-y-4">
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                            <p className="text-sm text-slate-500">Creating account as:</p>
                            <p className="text-lg font-bold text-teal-700 capitalize">{role}</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Phone Number</label>
                            <input
                                type="tel"
                                required
                                value={phoneNumber}
                                onChange={e => setPhoneNumber(e.target.value)}
                                className="w-full bg-white border border-slate-300 text-slate-900 rounded-xl px-4 py-3 focus:ring-2 focus:ring-teal-500 outline-none"
                                placeholder="+1 234 567 8900"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-teal-600 text-white font-bold py-3 rounded-xl hover:bg-teal-700 transition-all shadow-md"
                        >
                            {loading ? "Saving..." : "Finish Setup"}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-teal-50 relative overflow-hidden text-slate-900">
            {/* Background Blobs */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-200/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70"></div>
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-200/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70"></div>
            </div>

            <div className="bg-white/80 backdrop-blur-xl p-8 rounded-2xl shadow-2xl border border-white/50 w-full max-w-md z-10 relative">
                <div className="text-center mb-8">
                    <Link href="/" className="inline-block mb-4">
                        <span className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-purple-600">
                            PrivacyBook
                        </span>
                    </Link>
                    <h2 className="text-2xl font-semibold text-slate-800">
                        {isSignUp ? "Create Account" : "Welcome Back"}
                    </h2>
                </div>

                {/* Role Selector */}
                <div className="flex bg-slate-100 p-1 rounded-lg mb-6">
                    <button
                        onClick={() => setRole("user")}
                        className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${role === "user"
                            ? "bg-white text-teal-700 shadow-sm border border-slate-200"
                            : "text-slate-500 hover:text-slate-700"
                            }`}
                    >
                        Customer
                    </button>
                    <button
                        onClick={() => setRole("provider")}
                        className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${role === "provider"
                            ? "bg-white text-purple-700 shadow-sm border border-slate-200"
                            : "text-slate-500 hover:text-slate-700"
                            }`}
                    >
                        Provider
                    </button>
                </div>

                <form onSubmit={handleAuth} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Email</label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            className="w-full bg-white border border-slate-300 text-slate-900 rounded-xl px-4 py-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all"
                            placeholder="you@example.com"
                        />
                    </div>
                    {isSignUp && (
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Phone Number</label>
                            <input
                                type="tel"
                                required={isSignUp}
                                value={phoneNumber}
                                onChange={e => setPhoneNumber(e.target.value)}
                                className="w-full bg-white border border-slate-300 text-slate-900 rounded-xl px-4 py-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all"
                                placeholder="+1 234 567 8900"
                            />
                        </div>
                    )}
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Password</label>
                        <input
                            type="password"
                            required
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            className="w-full bg-white border border-slate-300 text-slate-900 rounded-xl px-4 py-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all"
                            placeholder="••••••••"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-teal-600 to-teal-500 text-white font-bold py-3 rounded-xl hover:shadow-lg hover:shadow-teal-500/30 transition-all transform hover:scale-[1.02] disabled:opacity-50"
                    >
                        {loading ? "Processing..." : (isSignUp ? "Sign Up" : "Log In")}
                    </button>
                </form>

                <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-slate-300"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-white/80 text-slate-500">Or continue with</span>
                    </div>
                </div>

                <button
                    onClick={handleGoogleLogin}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-3 bg-white border border-slate-300 text-slate-700 font-medium py-3 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50 shadow-sm"
                >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                    Google
                </button>

                <p className="mt-8 text-center text-sm text-slate-500">
                    {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
                    <button
                        onClick={() => setIsSignUp(!isSignUp)}
                        className="text-teal-600 hover:text-teal-700 font-medium"
                    >
                        {isSignUp ? "Log In" : "Sign Up"}
                    </button>
                </p>
            </div>
        </div>
    );
}
