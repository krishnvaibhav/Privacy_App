import { NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { getDocs, collection, query, orderBy, limit } from "firebase/firestore";

export async function GET() {
    try {
        const q = query(collection(db, "exposureTokens"), orderBy("timestamp", "desc"), limit(100));
        const snapshot = await getDocs(q);

        const allTokens: string[] = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.tokens && Array.isArray(data.tokens)) {
                allTokens.push(...data.tokens);
            }
        });

        return NextResponse.json({ tokens: allTokens });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Error fetching exposure list" }, { status: 500 });
    }
}
