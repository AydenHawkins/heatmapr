"use client";

import { useEffect } from "react";
import Cookies from "js-cookie";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
    const router = useRouter();

    useEffect(() => {
        const token = Cookies.get("ID");
        if (!token) {
            router.replace("/login");
        }
    }, [router]);

    const handleLogout = () => {
        Cookies.remove("ID", { path: "/" });
        router.replace("/login");
    };

    return (
        <main className="min-h-screen flex flex-col items-center justify-center bg-gray-100">
            <h1 className="text-3xl font-bold mb-8 text-gray-800">Settings</h1>

            <button
                onClick={handleLogout}
                className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg shadow-md transition"
            >
                Log out
            </button>

            <p className="mt-6 text-gray-600">
                Account preferences and more features coming soon...
            </p>
        </main>
    );
}