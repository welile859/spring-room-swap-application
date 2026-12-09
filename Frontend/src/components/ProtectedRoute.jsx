
import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import api from "../services/api";

function ProtectedRoute({ children }) {

    const [authenticated, setAuthenticated] = useState(null);

    useEffect(() => {

        let active = true;

        const checkAuthentication = async () => {

            try {

                const response = await api.get("/auth/me");

                if (active) {
                    setAuthenticated(response.status === 200);
                }

            } catch (error) {

                console.error("Authentication check failed:", error);

                if (active) {
                    setAuthenticated(false);
                }

            }
        };

        checkAuthentication();

        return () => {
            active = false;
        };

    }, []);

    if (authenticated === null) {
        return <p>Checking authentication...</p>;
    }

    if (!authenticated) {
        return <Navigate to="/login" replace />;
    }

    return children;
}

export default ProtectedRoute;
