"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import { useEffect, useState } from "react";
import { getBooking, Booking } from "@/lib/bookings";
import { useParams, useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import { doc, updateDoc } from "firebase/firestore";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";
import { getUserProfile } from "@/lib/auth";

export default function ProviderJobDetail() {
    const { id } = useParams();
    const router = useRouter();
    const [booking, setBooking] = useState<Booking | null>(null);
    const [loading, setLoading] = useState(true);
    const [accepting, setAccepting] = useState(false);

    useEffect(() => {
        if (id) {
            getBooking(id as string).then((data) => {
                setBooking(data);
                setLoading(false);
            });
        }
    }, [id]);

    // Retroactively fetch token for accepted jobs if missing
    useEffect(() => {
        if (booking && booking.status === "accepted" && auth.currentUser && booking.providerId === auth.currentUser.uid) {
            const encryptedToken = booking.encounterTokenEncrypted;

            if (!encryptedToken) return;

            const fetchToken = async () => {
                try {
                    const tokenRes = await fetch("/api/retrieveToken", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            encryptedToken: encryptedToken
                        })
                    });

                    if (tokenRes.ok) {
                        const { token } = await tokenRes.json();
                        if (token) {
                            const localTokensStr = localStorage.getItem("encounterTokens");
                            const localTokens: string[] = localTokensStr ? JSON.parse(localTokensStr) : [];
                            if (!localTokens.includes(token)) {
                                localTokens.push(token);
                                localStorage.setItem("encounterTokens", JSON.stringify(localTokens));
                                console.log("Token synced for existing job");
                            }
                        }
                    }
                } catch (e) {
                    console.error("Error syncing token:", e);
                }
            };
            fetchToken();
        }
    }, [booking]);

    const { addToast } = useToast();

    const handleAccept = async () => {
        if (!auth.currentUser || !booking) return;
        setAccepting(true);
        try {
            // Fetch provider profile to copy details
            const providerProfile = await getUserProfile(auth.currentUser.uid);

            // Update directly from client (Allowed by Security Rules)
            await updateDoc(doc(db, "bookings", booking.id), {
                status: "accepted",
                providerId: auth.currentUser.uid,
                providerName: providerProfile?.name || "Anonymous Provider",
                providerPhone: providerProfile?.phoneNumber || "No Phone"
            });

            // Retrieve and save encounter token for contact tracing
            try {
                if (booking.encounterTokenEncrypted) {
                    const tokenRes = await fetch("/api/retrieveToken", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            encryptedToken: booking.encounterTokenEncrypted
                        })
                    });

                    if (tokenRes.ok) {
                        const { token } = await tokenRes.json();
                        if (token) {
                            const localTokensStr = localStorage.getItem("encounterTokens");
                            const localTokens: string[] = localTokensStr ? JSON.parse(localTokensStr) : [];
                            if (!localTokens.includes(token)) {
                                localTokens.push(token);
                                localStorage.setItem("encounterTokens", JSON.stringify(localTokens));
                            }
                        }
                    }
                }
            } catch (tokenError) {
                console.error("Error retrieving token:", tokenError);
            }

            // Refresh local state to show address immediately
            const updatedBooking = await getBooking(booking.id);
            setBooking(updatedBooking);

            addToast("Job accepted! Address unlocked.", "success");
        } catch (e) {
            console.error("Error accepting job:", e);
            addToast("Failed to accept job. Please try again.", "error");
        } finally {
            setAccepting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-900">
                <div className="animate-pulse flex flex-col items-center">
                    <div className="h-8 w-8 bg-teal-600 rounded-full mb-4 animate-bounce"></div>
                    <p className="text-slate-500">Loading job details...</p>
                </div>
            </div>
        );
    }

    if (!booking) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-900">
                <div className="text-center">
                    <h1 className="text-2xl font-bold mb-4">Job Not Found</h1>
                    <Link href="/provider/home" className="text-teal-600 hover:text-teal-700">
                        Return to Dashboard
                    </Link>
                </div>
            </div>
        );
    }

    const isAccepted = booking.status === "accepted";

    return (
        <ProtectedRoute allowedRoles={["provider"]}>
            <div className="min-h-screen bg-slate-50 text-slate-900 relative overflow-hidden">
                {/* Background Effects */}
                <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                    <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-100/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70"></div>
                    <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-100/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70"></div>
                </div>

                {/* Navbar */}
                <nav className="relative z-10 border-b border-slate-200 bg-white/80 backdrop-blur-md">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex items-center justify-between h-16">
                            <Link href="/provider/home" className="text-xl font-bold text-purple-700">
                                PrivacyBook <span className="text-slate-500 text-xs font-normal ml-1 border border-slate-200 px-2 py-0.5 rounded-full">PROVIDER</span>
                            </Link>
                            <Link href="/provider/home" className="text-sm text-slate-500 hover:text-slate-800 transition-colors">
                                Back to Dashboard
                            </Link>
                        </div>
                    </div>
                </nav>

                <main className="relative z-10 max-w-3xl mx-auto px-4 py-12">
                    {/* Header Section */}
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="text-3xl font-bold text-slate-800 mb-2">
                                {isAccepted ? "Active Job" : "Job Opportunity"}
                            </h1>
                            <p className="text-slate-500">ID: <span className="font-mono text-sm">{booking.id}</span></p>
                        </div>
                        <div className={`px-4 py-2 rounded-full text-sm font-bold uppercase tracking-wider ${isAccepted
                            ? "bg-teal-100 text-teal-700 border border-teal-200"
                            : "bg-blue-100 text-blue-700 border border-blue-200"
                            }`}>
                            {isAccepted ? "Accepted" : "Open"}
                        </div>
                    </div>

                    {/* Main Content Grid */}
                    <div className="grid gap-6">

                        {/* Job Info Card */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-slate-800">
                                <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                Job Details
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <p className="text-sm text-slate-500 mb-1">Service Required</p>
                                    <p className="text-lg font-medium text-slate-800 capitalize">{booking.serviceType}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-slate-500 mb-1">Time Window</p>
                                    <p className="text-lg font-medium text-slate-800 capitalize">{booking.timeWindow}</p>
                                </div>
                                <div className="md:col-span-2">
                                    <p className="text-sm text-slate-500 mb-1">Location</p>
                                    {isAccepted ? (
                                        <div className="bg-teal-50 border border-teal-100 rounded-lg p-4 mt-1">
                                            <p className="text-lg font-bold text-teal-800">{booking.fullAddress}</p>
                                            <p className="text-sm text-teal-600 mt-1">{booking.suburb}</p>
                                            <div className="flex items-center gap-2 mt-3 text-xs text-teal-700">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16l2.879 2.879m0 0a3 3 0 104.243-4.242 3 3 0 00-4.243 4.242zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                Address Unlocked
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 mt-1">
                                            <p className="text-lg font-medium text-slate-400 blur-sm select-none">123 Hidden Street, Secret Location</p>
                                            <p className="text-sm text-slate-600 mt-1">{booking.suburb}</p>
                                            <div className="flex items-center gap-2 mt-3 text-xs text-amber-600 bg-amber-50 w-fit px-2 py-1 rounded border border-amber-100">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                </svg>
                                                Full address hidden until accepted
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Action Area */}
                        {!isAccepted && (
                            <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-100 rounded-2xl p-6 text-center">
                                <h3 className="text-xl font-bold text-purple-900 mb-2">Interested in this job?</h3>
                                <p className="text-slate-600 mb-6">Accepting this job will reveal the customer's full address and contact details.</p>
                                <button
                                    onClick={handleAccept}
                                    disabled={accepting}
                                    className="w-full md:w-auto px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition-all transform hover:scale-[1.02] disabled:opacity-50"
                                >
                                    {accepting ? "Accepting..." : "Accept Job Now"}
                                </button>
                            </div>
                        )}

                        {/* Active Job Actions */}
                        {isAccepted && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <button className="p-4 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 transition-all flex items-center justify-center gap-2 text-slate-700 font-medium shadow-sm">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0121 18.382V7.618a1 1 0 01-1.447-.894L15 7m0 13V7" />
                                    </svg>
                                    Open in Maps
                                </button>
                                <Link href="/provider/report" className="p-4 bg-white hover:bg-red-50 rounded-xl border border-slate-200 hover:border-red-200 transition-all flex items-center justify-center gap-2 text-red-600 font-medium shadow-sm">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                    Report Issue
                                </Link>
                            </div>
                        )}

                    </div>
                </main>
            </div>
        </ProtectedRoute>
    );
}
