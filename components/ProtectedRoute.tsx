"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { getUserProfile, UserRole } from "@/lib/auth";
import { onAuthStateChanged } from "firebase/auth";

interface Props {
    children: React.ReactNode;
    allowedRoles: UserRole[];
}

export default function ProtectedRoute({ children, allowedRoles }: Props) {
    const router = useRouter();
    const [authorized, setAuthorized] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                router.push("/login");
                return;
            }

            const profile = await getUserProfile(user.uid);
            if (!profile || !allowedRoles.includes(profile.role)) {
                // Redirect based on role if possible, or just to login/error
                if (profile?.role === "provider") router.push("/provider/home");
                else if (profile?.role === "user") router.push("/user/home");
                else router.push("/login");
                return;
            }

            setAuthorized(true);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [router, allowedRoles]);

    if (loading) return <div className="p-8">Loading...</div>;
    if (!authorized) return null;

    return <>{children}</>;
}
