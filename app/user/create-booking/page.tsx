"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import { addDoc, collection, serverTimestamp, doc, setDoc, updateDoc } from "firebase/firestore";
import TimeWindowSelector from "@/components/TimeWindowSelector";
import SuburbSelector from "@/components/SuburbSelector";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";
import { getUserProfile } from "@/lib/auth";

export default function CreateBooking() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        suburb: "",
        fullAddress: "",
        serviceType: "Cleaning",
        timeWindow: "morning"
    });

    const { addToast } = useToast();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!auth.currentUser) return;

        if (!formData.suburb || !formData.fullAddress) {
            addToast("Please fill in all fields.", "error");
            return;
        }

        setLoading(true);

        try {
            // 1. Create Booking in Firestore
            // Fetch user profile first to copy details (Privacy: Don't expose users collection)
            const userProfile = await getUserProfile(auth.currentUser.uid);

            // 1. Create Public Booking Doc
            const bookingData = {
                userId: auth.currentUser.uid,
                userName: userProfile?.name || "Anonymous User",
                userPhone: userProfile?.phoneNumber || "No Phone",
                providerId: null,
                suburb: formData.suburb,
                // fullAddress is REMOVED from public doc
                serviceType: formData.serviceType,
                timeWindow: formData.timeWindow,
                status: "pending",
                encounterTokenEncrypted: null,
                createdAt: serverTimestamp(),
            };
            const docRef = await addDoc(collection(db, "bookings"), bookingData);

            // 2. Create Private Details Doc (Address)
            // We use setDoc to specify the ID 'details' inside the 'private' subcollection
            const privateRef = doc(db, `bookings/${docRef.id}/private/details`);
            await setDoc(privateRef, {
                fullAddress: formData.fullAddress,
            });

            // 2. Call API to generate token (Encryption happens on server)
            const res = await fetch("/api/generateToken", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ bookingId: docRef.id }),
            });
            const data = await res.json();

            if (data.token && data.encryptedToken) {
                // 3. Save Encrypted Token to Firestore (User is authenticated)
                // Update Booking
                await updateDoc(doc(db, "bookings", docRef.id), {
                    encounterTokenEncrypted: data.encryptedToken
                });

                // Create Encounter Record
                await addDoc(collection(db, "encounters"), {
                    bookingId: docRef.id,
                    encryptedToken: data.encryptedToken,
                    createdAt: serverTimestamp()
                });

                // 4. Save plain token locally
                const currentTokens = JSON.parse(localStorage.getItem("encounterTokens") || "[]");
                currentTokens.push(data.token);
                localStorage.setItem("encounterTokens", JSON.stringify(currentTokens));
            }

            addToast("Booking created successfully!", "success");
            router.push("/user/home");
        } catch (e) {
            console.error(e);
            addToast("Error creating booking. Please try again.", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <ProtectedRoute allowedRoles={["user"]}>
            <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-teal-100 selection:text-teal-900 relative overflow-hidden">
                {/* Background Gradients */}
                <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                    <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-teal-100/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70"></div>
                    <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-100/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70"></div>
                </div>

                {/* Navbar */}
                <nav className="relative z-50 border-b border-slate-200 bg-white/80 backdrop-blur-md">
                    <div className="max-w-screen-xl flex items-center justify-between mx-auto p-4">
                        <Link href="/user/home" className="flex items-center space-x-2 text-slate-500 hover:text-slate-800 transition-colors">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
                            <span>Back to Dashboard</span>
                        </Link>
                        <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-purple-600">
                            New Request
                        </span>
                    </div>
                </nav>

                <div className="relative z-10 max-w-md mx-auto mt-10 p-6">
                    <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-200">
                        <h1 className="text-3xl font-bold mb-2 text-slate-800">Request Service</h1>
                        <p className="text-slate-500 mb-8 text-sm">Fill in the details below to book a professional.</p>

                        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-600 mb-2">Service Type</label>
                                <div className="relative">
                                    <select
                                        className="w-full bg-slate-50 border border-slate-300 text-slate-900 rounded-xl px-4 py-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none appearance-none transition-all"
                                        value={formData.serviceType}
                                        onChange={e => setFormData({ ...formData, serviceType: e.target.value })}
                                    >
                                        <option>Cleaning</option>
                                        <option>Plumbing</option>
                                        <option>Electrical</option>
                                    </select>
                                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500">
                                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-slate-600">Suburb</label>
                                <div className="[&_input]:w-full [&_input]:bg-slate-50 [&_input]:border-slate-300 [&_input]:text-slate-900 [&_input]:rounded-xl [&_input]:px-4 [&_input]:py-3 [&_input]:focus:ring-2 [&_input]:focus:ring-teal-500 [&_input]:outline-none">
                                    <SuburbSelector
                                        value={formData.suburb}
                                        onChange={val => setFormData({ ...formData, suburb: val })}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-600 mb-2">Full Address</label>
                                <textarea
                                    required
                                    className="w-full bg-slate-50 border border-slate-300 text-slate-900 rounded-xl px-4 py-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all min-h-[100px]"
                                    value={formData.fullAddress}
                                    onChange={e => setFormData({ ...formData, fullAddress: e.target.value })}
                                    placeholder="123 Main St, Apt 4B"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-slate-600">Time Window</label>
                                <div className="[&_select]:w-full [&_select]:bg-slate-50 [&_select]:border-slate-300 [&_select]:text-slate-900 [&_select]:rounded-xl [&_select]:px-4 [&_select]:py-3 [&_select]:focus:ring-2 [&_select]:focus:ring-teal-500 [&_select]:outline-none">
                                    <TimeWindowSelector
                                        value={formData.timeWindow}
                                        onChange={val => setFormData({ ...formData, timeWindow: val })}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full mt-4 bg-gradient-to-r from-teal-600 to-teal-500 text-white font-bold py-4 rounded-xl hover:shadow-lg hover:shadow-teal-500/30 transition-all transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? (
                                    <span className="flex items-center justify-center">
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Processing...
                                    </span>
                                ) : "Submit Request"}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}
