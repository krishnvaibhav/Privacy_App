"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, query, orderBy, limit, getDocs } from "firebase/firestore";

export default function ExposureStatus() {
    const [status, setStatus] = useState<"safe" | "exposed" | "checking">("checking");

    useEffect(() => {
        async function check() {
            try {
                const localTokensStr = localStorage.getItem("encounterTokens");
                const localTokens: string[] = localTokensStr ? JSON.parse(localTokensStr) : [];

                if (localTokens.length === 0) {
                    setStatus("safe");
                    return;
                }

                // Fetch exposure tokens directly from Firestore
                const q = query(collection(db, "exposureTokens"), orderBy("reportedAt", "desc"), limit(100));
                const snapshot = await getDocs(q);

                const exposureTokens: string[] = [];
                snapshot.forEach(doc => {
                    const data = doc.data();
                    if (data.tokens && Array.isArray(data.tokens)) {
                        exposureTokens.push(...data.tokens);
                    }
                });


                const isExposed = localTokens.some(token => exposureTokens.includes(token));
                setStatus(isExposed ? "exposed" : "safe");
            } catch (e) {
                console.error("Error checking exposure:", e);
                setStatus("safe"); // Default to safe on error for now
            }
        }
        check();
    }, []);

    if (status === "checking") return <div>Checking exposure status...</div>;

    return (
        <div>
            {status === "exposed" ? (
                <div className="bg-red-100 text-red-800 p-4 rounded border border-red-300">⚠️ Potential Exposure Detected</div>
            ) : (
                <div className="bg-green-100 text-green-800 p-4 rounded border border-green-300">✅ No Exposure Detected</div>
            )}

        </div>
    );
}
