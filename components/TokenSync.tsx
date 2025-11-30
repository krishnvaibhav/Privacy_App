"use client";

import { useEffect } from "react";
import { db, auth } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";

export default function TokenSync({ role }: { role: "user" | "provider" }) {
    useEffect(() => {
        const sync = async () => {
            if (!auth.currentUser) return;

            const localTokensStr = localStorage.getItem("encounterTokens");
            const localTokens: string[] = localTokensStr ? JSON.parse(localTokensStr) : [];

            // If we already have tokens, maybe we don't need to sync every time?
            // But to be safe and fix the user's issue, let's sync if we have < 1 token OR just always sync in background.
            // Let's always sync for now to guarantee consistency.

            try {
                const constraints = [
                    where(role === "user" ? "userId" : "providerId", "==", auth.currentUser.uid)
                ];

                // Providers only get tokens for accepted jobs
                if (role === "provider") {
                    constraints.push(where("status", "==", "accepted"));
                }

                const q = query(collection(db, "bookings"), ...constraints);
                const snapshot = await getDocs(q);

                const encryptedTokens: string[] = [];
                snapshot.forEach(doc => {
                    const data = doc.data();
                    if (data.encounterTokenEncrypted) {
                        encryptedTokens.push(data.encounterTokenEncrypted);
                    }
                });

                if (encryptedTokens.length === 0) return;

                // Decrypt tokens
                const tokenPromises = encryptedTokens.map(async (encToken) => {
                    try {
                        const res = await fetch("/api/retrieveToken", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ encryptedToken: encToken })
                        });
                        if (res.ok) {
                            const data = await res.json();
                            return data.token;
                        }
                    } catch (e) {
                        console.error("Failed to decrypt token", e);
                    }
                    return null;
                });

                const fetchedTokens = await Promise.all(tokenPromises);
                const validFetchedTokens = fetchedTokens.filter(t => t !== null) as string[];

                // Merge with local tokens (deduplicate)
                const allTokens = Array.from(new Set([...localTokens, ...validFetchedTokens]));

                if (allTokens.length > localTokens.length) {
                    localStorage.setItem("encounterTokens", JSON.stringify(allTokens));
                    console.log("Synced tokens:", allTokens.length);
                    // Force reload to update ExposureStatus? 
                    // Better: ExposureStatus should listen to storage or we trigger an event.
                    // For now, a reload or just waiting for next check is fine.
                    // Actually, ExposureStatus runs on mount. If this runs after, it might miss it.
                    // We should trigger a custom event.
                    window.dispatchEvent(new Event("tokensUpdated"));
                }

            } catch (e) {
                console.error("Token sync failed:", e);
            }
        };

        sync();
    }, [role]);

    return null; // Headless component
}
