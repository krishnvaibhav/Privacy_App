"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import ExposureStatus from "@/components/ExposureStatus";

export default function UserExposure() {
    return (
        <ProtectedRoute allowedRoles={["user"]}>
            <div className="p-8 max-w-md mx-auto">
                <h1 className="text-2xl font-bold mb-6">Exposure Check</h1>
                <ExposureStatus />
                <p className="mt-4 text-gray-600">
                    This check compares your local anonymous tokens against the list of reported positive tokens.
                    No personal data is sent to the server during this check.
                </p>
            </div>
        </ProtectedRoute>
    );
}
