"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import BookingCard from "@/components/BookingCard";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { doc, updateDoc } from "firebase/firestore";
import { getOpenJobs, Booking } from "@/lib/bookings";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";

export default function ProviderJobs() {
    const [jobs, setJobs] = useState<Booking[]>([]);
    const router = useRouter();
    const { addToast } = useToast();

    useEffect(() => {
        getOpenJobs().then(setJobs);
    }, []);

    const handleAccept = async (bookingId: string) => {
        if (!auth.currentUser) return;
        try {
            await updateDoc(doc(db, "bookings", bookingId), {
                status: "accepted",
                providerId: auth.currentUser.uid
            });
            // Refresh or redirect
            router.push("/provider/home");
            addToast("Job accepted successfully!", "success");
        } catch (e) {
            console.error(e);
            addToast("Error accepting job. Please try again.", "error");
        }
    };

    return (
        <ProtectedRoute allowedRoles={["provider"]}>
            <div className="p-8 max-w-4xl mx-auto">
                <h1 className="text-2xl font-bold mb-8">Available Jobs</h1>
                <div className="grid gap-4">
                    {jobs.map(job => (
                        <BookingCard
                            key={job.id}
                            booking={job}
                            role="provider"
                            onAccept={handleAccept}
                        />
                    ))}
                    {jobs.length === 0 && <p className="text-gray-500">No jobs available.</p>}
                </div>
            </div>
        </ProtectedRoute>
    );
}
