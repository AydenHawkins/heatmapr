"use client";

/*Basically the entire form is ai generated, with edits made to the text and CSS to fit the app
actually handling the submit and making the API call still needs to be implemented*/
import { useState } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { useEffect } from "react";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const router = useRouter();
    const [error, setError] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        try {
            const response = await fetch("http://localhost:4000/api/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email, password }),
            });

            console.log(response.status);

            if (response.status === 200) {
                const data = await response.json();
                const jwt = data.accessToken;
                if (jwt) {
                    Cookies.set("ID", jwt, { expires: 1 });
                    router.push("/heatmap");
                } else {
                    setError("Login succeeded but no token received.");
                }
            } else {
                const data = await response.json();
                setError(data.error || "An error occurred. Please try again.");
            }
        } catch (error) {
            console.error("Error logging in:", error);
        }
    }

    useEffect(() => {
        if (Cookies.get("ID")) {
            router.push("/heatmap");
        }
    }, [router]);

    return (
        <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-200 dark:from-gray-900 dark:to-gray-800">
            <div className="w-full max-w-md bg-white dark:bg-gray-950 rounded-xl shadow-lg p-8 border border-gray-200 dark:border-gray-800">
                <h1 className="text-6xl font-bold mb-6 text-center text-orange-300 dark:text-orange-300">
                    Heatmapr
                </h1>
                {error && (
                    <div
                        data-testid="login-error"
                        className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-center">
                        {error}
                    </div>
                )}
                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label
                            htmlFor="email"
                            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                        >
                            Email
                        </label>
                        <input
                            type="email"
                            id="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter your email"
                        />
                    </div>
                    <div>
                        <label
                            htmlFor="password"
                            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                        >
                            Password
                        </label>
                        <input
                            type="password"
                            id="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter your password"
                        />
                    </div>
                    <div className="flex justify-start mt-2 mb-4">
                        <a
                            href="/reset"
                            className="text-sm text-blue-600 hover:underline dark:text-blue-400"
                        >
                            Forgot Password?
                        </a>
                    </div>
                    <button
                        type="submit"
                        className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    >
                        Login
                    </button>
                    <a
                        href="/register"
                        className="w-full block mt-3 py-2 px-4 text-center bg-orange-500 hover:bg-orange-600 dark:bg-orange-500 dark:hover:bg-orange-600 text-white dark:text-white font-semibold rounded-lg shadow focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    >
                        Register
                    </a>
                </form>
            </div>
        </main>
    );
}
