"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import { useEffect, useState } from "react";
import { getBooking, Booking } from "@/lib/bookings";
import { useParams } from "next/navigation";
import Link from "next/link";

export default function UserBookingDetail() {
    const { id } = useParams();
    const [booking, setBooking] = useState<Booking | null>(null);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        if (id) {
            getBooking(id as string).then((data) => {
                setBooking(data);
                setLoading(false);
            });
        }
    }, [id]);

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-900">
                <div className="animate-pulse flex flex-col items-center">
                    <div className="h-8 w-8 bg-teal-600 rounded-full mb-4 animate-bounce"></div>
                    <p className="text-slate-500">Loading booking details...</p>
                </div>
            </div>
        );
    }

    if (!booking) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-900">
                <div className="text-center">
                    <h1 className="text-2xl font-bold mb-4">Booking Not Found</h1>
                    <Link href="/user/home" className="text-teal-600 hover:text-teal-700">
                        Return to Dashboard
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <ProtectedRoute allowedRoles={["user"]}>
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
                            <Link href="/user/home" className="text-xl font-bold text-teal-700">
                                PrivacyBook
                            </Link>
                            <Link href="/user/home" className="text-sm text-slate-500 hover:text-slate-800 transition-colors">
                                Back to Dashboard
                            </Link>
                        </div>
                    </div>
                </nav>

                <main className="relative z-10 max-w-3xl mx-auto px-4 py-12">
                    {/* Header Section */}
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="text-3xl font-bold text-slate-800 mb-2">Booking Details</h1>
                            <p className="text-slate-500">ID: <span className="font-mono text-sm">{booking.id}</span></p>
                        </div>
                        <div className={`px-4 py-2 rounded-full text-sm font-bold uppercase tracking-wider ${booking.status === "accepted"
                            ? "bg-teal-100 text-teal-700 border border-teal-200"
                            : "bg-amber-100 text-amber-700 border border-amber-200"
                            }`}>
                            {booking.status}
                        </div>
                    </div>

                    {/* Main Content Grid */}
                    <div className="grid gap-6">

                        {/* Service Info Card */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-slate-800">
                                <svg className="w-5 h-5 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                                Service Information
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <p className="text-sm text-slate-500 mb-1">Service Type</p>
                                    <p className="text-lg font-medium text-slate-800 capitalize">{booking.serviceType}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-slate-500 mb-1">Time Window</p>
                                    <p className="text-lg font-medium text-slate-800 capitalize">{booking.timeWindow}</p>
                                </div>
                                <div className="md:col-span-2">
                                    <p className="text-sm text-slate-500 mb-1">Location</p>
                                    <p className="text-lg font-medium text-slate-800">{booking.fullAddress || "Address Hidden"}</p>
                                    <p className="text-sm text-slate-400">{booking.suburb}</p>
                                </div>
                            </div>
                        </div>

                        {/* Provider Info Card (Conditional) */}
                        {booking.status === "accepted" && booking.providerId ? (
                            <div className="bg-gradient-to-br from-white to-purple-50 border border-purple-100 rounded-2xl p-6 shadow-sm">
                                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-purple-700">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                    </svg>
                                    Assigned Provider
                                </h2>
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-xl font-bold border border-purple-200">
                                        {(booking.providerName || "P").charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <p className="text-lg font-bold text-slate-800">{booking.providerName || "Provider"}</p>
                                        <p className="text-sm text-slate-500">Verified Provider</p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex items-center justify-center text-slate-500 italic">
                                Waiting for a provider to accept your request...
                            </div>
                        )}

                        {/* Privacy & Safety Card */}
                        <div className="bg-teal-50 border border-teal-100 rounded-2xl p-6">
                            <div className="flex items-start gap-4">
                                <div className="p-2 bg-teal-100 rounded-lg text-teal-600">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-teal-800 mb-1">Privacy Protected</h3>
                                    <p className="text-sm text-teal-600">
                                        Your address is encrypted and only shared with the provider after they accept the job.
                                        An anonymous contact tracing token has been generated for this encounter.
                                    </p>
                                </div>
                            </div>
                        </div>

                    </div>
                </main>
            </div>
        </ProtectedRoute>
    );
}
