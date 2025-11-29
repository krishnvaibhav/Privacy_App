"use client";

import { auth } from "@/lib/firebase";
import { useEffect, useState } from "react";

export default function DebugEnvPage() {
    const [envVars, setEnvVars] = useState<any>({});
    const [firebaseConfig, setFirebaseConfig] = useState<any>({});

    useEffect(() => {
        setEnvVars({
            apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
            authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
            projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        });

        // @ts-ignore
        setFirebaseConfig(auth.app.options);
    }, []);

    return (
        <div className="p-8 font-mono">
            <h1 className="text-2xl font-bold mb-4">Environment Variable Debugger</h1>

            <h2 className="text-xl font-bold mt-4">1. process.env values</h2>
            <pre className="bg-gray-100 p-4 rounded mt-2">
                {JSON.stringify(envVars, null, 2)}
            </pre>

            <h2 className="text-xl font-bold mt-4">2. Firebase App Config</h2>
            <pre className="bg-gray-100 p-4 rounded mt-2">
                {JSON.stringify(firebaseConfig, null, 2)}
            </pre>

            <div className="mt-8 p-4 bg-yellow-100 rounded">
                <p><strong>Diagnosis:</strong></p>
                <ul className="list-disc ml-5 mt-2">
                    <li>If <strong>process.env</strong> values are <code>undefined</code>, Next.js is not reading <code>.env.local</code>.</li>
                    <li>If <strong>Firebase App Config</strong> is missing <code>authDomain</code>, that explains the error.</li>
                </ul>
            </div>
        </div>
    );
}
