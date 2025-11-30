"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ReportPositive() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const handleReport = async () => {
        if (!confirm("Are you sure you want to report a positive test? This will upload your anonymous encounter tokens.")) return;

        setLoading(true);
        try {
            const localTokensStr = localStorage.getItem("encounterTokens");
            const localTokens: string[] = localTokensStr ? JSON.parse(localTokensStr) : [];

            // Provider already has plain tokens, so we upload them directly
            // No need to call API for decryption
            await import("firebase/firestore").then(async ({ addDoc, collection, serverTimestamp, query, where, getDocs }) => {
                const { db, auth } = await import("@/lib/firebase");

                if (!auth.currentUser) {
                    throw new Error("User not authenticated");
                }

                // If no local tokens, try to fetch from accepted bookings (Recovery mechanism)
                let tokensToReport = [...localTokens];

                if (tokensToReport.length === 0) {
                    const q = query(
                        collection(db, "bookings"),
                        where("providerId", "==", auth.currentUser.uid),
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

                    if (encryptedTokens.length > 0) {
                        const res = await fetch("/api/reportPositive", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ encryptedTokens }),
                        });

                        if (res.ok) {
                            const data = await res.json();
                            if (data.tokens) {
                                tokensToReport = data.tokens;
                            }
                        }
                    }
                }

                if (tokensToReport.length === 0) {
                    alert("No interactions found to report.");
                    return;
                }

                await addDoc(collection(db, "exposureTokens"), {
                    tokens: tokensToReport,
                    reportedAt: serverTimestamp(),
                    reportDate: new Date().toISOString().split('T')[0],
                    reporterId: auth.currentUser.uid,
                    role: "provider"
                });
            });

            alert("Report submitted successfully. Alerts sent anonymously.");
            router.push("/provider/home");
        } catch (e) {
            console.error(e);
            alert("Error submitting report");
        } finally {
            setLoading(false);
        }
    };

    return (
        <ProtectedRoute allowedRoles={["provider"]}>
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
                            <Link href="/provider/home" className="text-xl font-bold text-purple-700">
                                PrivacyBook <span className="text-slate-500 text-xs font-normal ml-1 border border-slate-200 px-2 py-0.5 rounded-full">PROVIDER</span>
                            </Link>
                            <Link href="/provider/home" className="text-sm text-slate-500 hover:text-slate-800 transition-colors">
                                Cancel
                            </Link>
                        </div>
                    </div>
                </nav>

                <main className="relative z-10 max-w-xl mx-auto px-4 py-12">
                    <div className="bg-white rounded-2xl shadow-xl border border-red-100 p-8 text-center">
                        <div className="inline-flex p-4 bg-red-100 rounded-full text-red-600 mb-6">
                            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>

                        <h1 className="text-2xl font-bold text-slate-800 mb-4">Report Positive Test</h1>
                        <p className="text-slate-600 mb-8">
                            If you have tested positive, please report it here.
                            Your anonymous encounter tokens will be uploaded so others can check their exposure risk.
                            Your identity will <strong>NOT</strong> be shared.
                        </p>

                        <button
                            onClick={handleReport}
                            disabled={loading}
                            className="w-full bg-red-600 text-white px-8 py-4 rounded-xl font-bold hover:bg-red-700 hover:shadow-lg hover:shadow-red-500/30 transition-all transform hover:scale-[1.02] disabled:opacity-50"
                        >
                            {loading ? "Submitting..." : "I Tested Positive"}
                        </button>
                    </div>
                </main>
            </div>
        </ProtectedRoute>
    );
}
