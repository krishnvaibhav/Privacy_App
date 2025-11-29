import { db } from "./firebase";
import { collection, getDocs, orderBy, query, limit } from "firebase/firestore";

export interface ExposureReport {
    tokens: string[];
    timestamp: any;
}

export async function getExposureReports(): Promise<ExposureReport[]> {
    const q = query(collection(db, "exposureTokens"), orderBy("timestamp", "desc"), limit(50));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as ExposureReport);
}
