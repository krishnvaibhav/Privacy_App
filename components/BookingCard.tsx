import { Booking } from "@/lib/bookings";
import Link from "next/link";

interface Props {
    booking: Booking;
    role: "user" | "provider";
    onAccept?: (id: string) => void;
}

export default function BookingCard({ booking, role, onAccept }: Props) {
    const showAddress = role === "user" || (role === "provider" && booking.status === "accepted");

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h3 className="font-bold text-lg text-slate-800 capitalize">{booking.serviceType}</h3>
                    <p className="text-slate-500 text-sm">Suburb: {booking.suburb}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${booking.status === "accepted"
                    ? "bg-teal-100 text-teal-700"
                    : "bg-slate-100 text-slate-600"
                    }`}>
                    {booking.status}
                </span>
            </div>

            <div className="mb-4">
                <p className="text-slate-600 flex items-center gap-2">
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    {booking.timeWindow}
                </p>
            </div>

            {showAddress ? (
                <div className="mt-4 bg-teal-50 border border-teal-100 p-3 rounded-xl">
                    <p className="font-mono text-teal-800 text-sm">{booking.fullAddress}</p>
                </div>
            ) : (
                <div className="mt-4 bg-slate-50 border border-slate-100 p-3 rounded-xl">
                    <p className="italic text-slate-400 text-sm flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                        Address hidden until accepted
                    </p>
                </div>
            )}

            <div className="mt-6 flex gap-3">
                <Link
                    href={role === "provider" ? `/provider/job/${booking.id}` : `/user/booking/${booking.id}`}
                    className="flex-1 text-center py-2 px-4 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-800 transition-colors font-medium text-sm"
                >
                    View Details
                </Link>
                {role === "provider" && booking.status === "pending" && onAccept && (
                    <button
                        onClick={() => onAccept(booking.id)}
                        className="flex-1 bg-teal-600 text-white py-2 px-4 rounded-lg hover:bg-teal-700 transition-colors font-medium text-sm shadow-sm"
                    >
                        Accept Job
                    </button>
                )}
            </div>
        </div>
    );
}
