import { db } from "./firebase";
import { collection, doc, getDoc, getDocs, query, where, DocumentData } from "firebase/firestore";

export interface Booking {
    id: string;
    userId: string;
    providerId: string | null;
    suburb: string;
    fullAddress: string;
    serviceType: string;
    timeWindow: "morning" | "afternoon" | "evening";
    status: "pending" | "accepted";
    encounterTokenEncrypted?: string;
    createdAt: any;
    providerName?: string;
    providerPhone?: string;
    userName?: string;
    userPhone?: string;
}

export async function getBooking(bookingId: string): Promise<Booking | null> {
    const docRef = doc(db, "bookings", bookingId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        const data = docSnap.data() as Booking;
        data.id = docSnap.id;

        // If accepted, try to fetch private details
        // In a real app, we'd check if the current user is the provider or owner
        // Try to fetch private details (Address)
        // This will succeed if:
        // 1. User is the owner (via Firestore Rules)
        // 2. User is the assigned provider (via Firestore Rules)
        try {
            const privateSnap = await getDoc(doc(db, `bookings/${bookingId}/private/details`));
            if (privateSnap.exists()) {
                data.fullAddress = privateSnap.data().fullAddress;
            }
        } catch (e) {
            // Permission denied - expected for unassigned providers
            // console.log("Private details not accessible");
        }

        return data;
    }
    return null;
}

export async function getUserBookings(userId: string): Promise<Booking[]> {
    const q = query(collection(db, "bookings"), where("userId", "==", userId));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
}

export async function getProviderJobs(providerId: string): Promise<Booking[]> {
    const q = query(collection(db, "bookings"), where("providerId", "==", providerId));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
}

export async function getOpenJobs(suburb?: string): Promise<Booking[]> {
    // In a real app, we'd filter by suburb if provided, and status == pending
    let q = query(collection(db, "bookings"), where("status", "==", "pending"));
    if (suburb) {
        q = query(collection(db, "bookings"), where("status", "==", "pending"), where("suburb", "==", suburb));
    }
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
}
