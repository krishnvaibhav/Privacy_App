import { NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { doc, updateDoc } from "firebase/firestore";

export async function POST(request: Request) {
    try {
        const { bookingId, providerId } = await request.json();

        if (!bookingId || !providerId) {
            return NextResponse.json({ error: "Missing fields" }, { status: 400 });
        }

        // Update booking status
        await updateDoc(doc(db, "bookings", bookingId), {
            status: "accepted",
            providerId: providerId,
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Error accepting booking" }, { status: 500 });
    }
}
