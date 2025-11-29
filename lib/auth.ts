import { db } from "./firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { User as FirebaseUser } from "firebase/auth";

export type UserRole = "user" | "provider";

export interface UserProfile {
    uid: string;
    name: string;
    role: UserRole;
    phoneNumber?: string;
    createdAt: any;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
    const docRef = doc(db, "users", uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return docSnap.data() as UserProfile;
    }
    return null;
}

export async function createUserProfile(user: FirebaseUser, role: UserRole, name: string, phoneNumber: string) {
    const userRef = doc(db, "users", user.uid);
    const profile: UserProfile = {
        uid: user.uid,
        name: name,
        role: role,
        phoneNumber: phoneNumber,
        createdAt: serverTimestamp(),
    };
    await setDoc(userRef, profile);
    return profile;
}
