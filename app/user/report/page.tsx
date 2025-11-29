"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { auth, db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp, query, where, getDocs } from "firebase/firestore";
import { useToast } from "@/components/ToastProvider";

export default function ReportPositivePage() {
    const router = useRouter();
    const [date, setDate] = useState("");
    const [loading, setLoading] = useState(false);
    const [confirmed, setConfirmed] = useState(false);

    const { addToast } = useToast();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!confirmed) {
            addToast("Please confirm the information.", "error");
            return;
        }

        setLoading(true);
        try {
            if (!auth.currentUser) {
                addToast("You must be logged in.", "error");
                return;
            }

            // 1. Fetch user's accepted bookings to get encrypted tokens
            // This runs on client, so it's authenticated and allowed by rules
            const q = query(
                collection(db, "bookings"),
                where("userId", "==", auth.currentUser.uid),
                where("status", "==", "accepted")
            );
            const snapshot = await getDocs(q);
            const encryptedTokens: string[] = [];

            snapshot.forEach(doc => {
                const data = doc.data();
                if (data.encounterTokenEncrypted) {
                    encryptedTokens.push(data.encounterTokenEncrypted);
                }
            });

            if (encryptedTokens.length === 0) {
                addToast("No recent contacts found to alert.", "success"); // Not an error, just nothing to do
                router.push("/user/home");
                return;
            }

            // 2. Send encrypted tokens to API for decryption
            const res = await fetch("/api/reportPositive", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ encryptedTokens }),
            });

            if (!res.ok) throw new Error("Failed to decrypt tokens");

            const { tokens } = await res.json();

            // 3. Write decrypted tokens to exposureTokens collection
            if (tokens && tokens.length > 0) {
                await addDoc(collection(db, "exposureTokens"), {
                    tokens: tokens,
                    reportedAt: serverTimestamp(),
                    reportDate: date,
                    reporterId: auth.currentUser.uid
                });
            }

            addToast("Report submitted. Alerts sent anonymously.", "success");
            router.push("/user/home");
        } catch (e) {
            console.error(e);
            addToast("Error submitting report.", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <ProtectedRoute allowedRoles={["user"]}>
            <div className="min-h-screen bg-slate-50 text-slate-900 relative overflow-hidden">
                {/* Background Effects */}
                <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                    <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-100/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70"></div>
                    <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-orange-100/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70"></div>
                </div>

                {/* Navbar */}
                <nav className="relative z-10 border-b border-slate-200 bg-white/80 backdrop-blur-md">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex items-center justify-between h-16">
                            <Link href="/user/home" className="text-xl font-bold text-teal-700">
                                PrivacyBook
                            </Link>
                            <Link href="/user/home" className="text-sm text-slate-500 hover:text-slate-800 transition-colors">
                                Cancel
                            </Link>
                        </div>
                    </div>
                </nav>

                <main className="relative z-10 max-w-xl mx-auto px-4 py-12">
                    <div className="bg-white rounded-2xl shadow-xl border border-red-100 p-8">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-red-100 rounded-full text-red-600">
                                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-slate-800">Report Positive Test</h1>
                                <p className="text-slate-500 text-sm">Help protect your community anonymously.</p>
                            </div>
                        </div>

                        <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-8">
                            <h3 className="font-semibold text-red-800 mb-2">How this works:</h3>
                            <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
                                <li>Your identity remains <strong>completely anonymous</strong>.</li>
                                <li>We will notify providers you encountered during your infectious period.</li>
                                <li>We do <strong>not</strong> share your name or address in these alerts.</li>
                            </ul>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-600 mb-2">
                                    Date of Positive Test (or Symptom Onset)
                                </label>
                                <input
                                    type="date"
                                    required
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-300 text-slate-900 rounded-xl px-4 py-3 focus:ring-2 focus:ring-red-500 outline-none"
                                />
                            </div>

                            <div className="flex items-start gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                                <input
                                    type="checkbox"
                                    id="confirm"
                                    checked={confirmed}
                                    onChange={(e) => setConfirmed(e.target.checked)}
                                    className="mt-1 w-5 h-5 rounded border-slate-300 text-red-600 focus:ring-red-500 bg-white"
                                />
                                <label htmlFor="confirm" className="text-sm text-slate-600 cursor-pointer">
                                    I confirm that I have tested positive for COVID-19 and authorize PrivacyBook to send anonymous exposure alerts to my recent contacts.
                                </label>
                            </div>

                            <button
                                type="submit"
                                disabled={loading || !confirmed}
                                className="w-full bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold py-4 rounded-xl hover:shadow-lg hover:shadow-red-500/30 transition-all transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? "Submitting Report..." : "Submit Anonymous Report"}
                            </button>
                        </form>
                    </div>
                </main>
            </div>
        </ProtectedRoute>
    );
}
