"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import ExposureStatus from "@/components/ExposureStatus";
import BookingCard from "@/components/BookingCard";
import { useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { getUserBookings, Booking } from "@/lib/bookings";
import Link from "next/link";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";

import TokenSync from "@/components/TokenSync";

export default function UserHome() {
    const [bookings, setBookings] = useState<Booking[]>([]);
    const router = useRouter();

    const { addToast } = useToast();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (user) {
                getUserBookings(user.uid)
                    .then(setBookings)
                    .catch(e => {
                        console.error("Error fetching bookings:", e);
                        addToast("Failed to load bookings.", "error");
                    });
            }
        });
        return () => unsubscribe();
    }, []);

    const handleLogout = async () => {
        await signOut(auth);
        router.push("/login");
    };

    return (
        <ProtectedRoute allowedRoles={["user"]}>
            <TokenSync role="user" />
            <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-teal-100 selection:text-teal-900 relative overflow-hidden">
                {/* Background Blobs */}
                <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                    <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-teal-100/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70"></div>
                    <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-100/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70"></div>
                </div>

                {/* Navbar */}
                <nav className="relative z-50 border-b border-slate-200 bg-white/80 backdrop-blur-md">
                    <div className="max-w-screen-xl flex items-center justify-between mx-auto p-4">
                        <span className="text-2xl font-bold text-teal-700">
                            PrivacyBook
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
                        <h1 className="text-3xl font-bold text-slate-800">My Bookings</h1>
                        <Link
                            href="/user/create-booking"
                            className="bg-teal-600 text-white px-6 py-2.5 rounded-xl hover:bg-teal-700 hover:shadow-lg hover:shadow-teal-500/20 transition-all transform hover:scale-105 font-medium"
                        >
                            + New Booking
                        </Link>
                    </div>

                    <div className="mb-8 flex flex-col md:flex-row gap-6">
                        <div className="flex-1">
                            <ExposureStatus />
                        </div>
                        <div className="flex items-center">
                            <Link
                                href="/user/report"
                                className="w-full md:w-auto px-6 py-3 bg-red-50 border border-red-200 text-red-600 rounded-xl hover:bg-red-100 transition-all flex items-center justify-center gap-2 font-medium"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                                Report Positive Test
                            </Link>
                        </div>
                    </div>

                    <div className="grid gap-4">
                        {bookings.map(booking => (
                            <BookingCard key={booking.id} booking={booking} role="user" />
                        ))}
                        {bookings.length === 0 && (
                            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 shadow-sm">
                                <p className="text-slate-500 mb-4">No bookings found.</p>
                                <Link href="/user/create-booking" className="text-teal-600 hover:text-teal-700 font-medium">
                                    Create your first booking &rarr;
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}
