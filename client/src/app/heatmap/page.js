"use client";

import React, { useEffect, useState } from "react";
import Cookies from "js-cookie";

export default function Home() {
    const [hasIdCookie, setHasIdCookie] = useState(undefined);

    useEffect(() => {
        setHasIdCookie(Cookies.get("ID"));
    }, []);

    if (hasIdCookie === undefined) {
        return (
            <main>
                <h1>Loading...</h1>
            </main>
        );
    }

    if (hasIdCookie) {
        return (
            <main>
                <h1>Heatmap</h1>
            </main>
        );
    } else {
        return (
            <main>
                <h1>Error: Not logged in</h1>
                <a href="/login" className="text-blue-500 underline">Go to Login</a>
            </main>
        );
    }
}