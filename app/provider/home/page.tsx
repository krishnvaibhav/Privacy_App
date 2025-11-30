"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import BookingCard from "@/components/BookingCard";
import ExposureStatus from "@/components/ExposureStatus";
import { useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { getProviderJobs, Booking } from "@/lib/bookings";
import Link from "next/link";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";

import TokenSync from "@/components/TokenSync";

export default function ProviderHome() {
    const [jobs, setJobs] = useState<Booking[]>([]);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (user) {
                getProviderJobs(user.uid).then(setJobs);
            }
        });
        return () => unsubscribe();
    }, []);

    const handleLogout = async () => {
        await signOut(auth);
        router.push("/login");
    };

    return (
        <ProtectedRoute allowedRoles={["provider"]}>
            <TokenSync role="provider" />
            <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-purple-100 selection:text-purple-900 relative overflow-hidden">
                {/* Background Blobs */}
                <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                    <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-100/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70"></div>
                    <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-pink-100/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70"></div>
                </div>

                {/* Navbar */}
                <nav className="relative z-50 border-b border-slate-200 bg-white/80 backdrop-blur-md">
                    <div className="max-w-screen-xl flex items-center justify-between mx-auto p-4">
                        <span className="text-2xl font-bold text-purple-700">
                            Provider Portal
                        </span>
                        <button
                            onClick={handleLogout}
                            className="text-slate-500 hover:text-slate-800 transition-colors text-sm font-medium"
                        >
                            Log Out
                        </button>
                    </div>
                </nav>

                <div className="relative z-10 max-w-4xl mx-auto p-8">
                    <div className="flex justify-between items-center mb-8">
                        <h1 className="text-3xl font-bold text-slate-800">Dashboard</h1>
                        <div className="flex gap-4">
                            <Link
                                href="/provider/jobs"
                                className="bg-white hover:bg-slate-50 text-slate-700 px-5 py-2.5 rounded-xl border border-slate-200 shadow-sm transition-all font-medium"
                            >
                                Find Jobs
                            </Link>
                            <Link
                                href="/provider/report"
                                className="bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 px-5 py-2.5 rounded-xl transition-all font-medium"
                            >
                                Report Positive
                            </Link>
                        </div>
                    </div>

                    <div className="mb-8">
                        <ExposureStatus />
                    </div>

                    <h2 className="text-xl font-semibold mb-4 text-slate-600">My Accepted Jobs</h2>
                    <div className="grid gap-4">
                        {jobs.map(job => (
                            <BookingCard key={job.id} booking={job} role="provider" />
                        ))}
                        {jobs.length === 0 && (
                            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 shadow-sm">
                                <p className="text-slate-500 mb-4">No active jobs.</p>
                                <Link href="/provider/jobs" className="text-purple-600 hover:text-purple-700 font-medium">
                                    Browse available jobs &rarr;
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}
