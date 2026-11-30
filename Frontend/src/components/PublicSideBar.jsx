
import React, { useState, useEffect } from "react";
import {
    FiHome,
    FiPlusSquare,
    FiMessageSquare,
    FiUser,
    FiLogIn,
    FiUserPlus,
    FiLogOut
} from "react-icons/fi";

import { useNavigate, useLocation } from "react-router-dom";
import { logoutUser } from "../services/api";

function PublicSidebar() {

    const navigate = useNavigate();
    const location = useLocation();

    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [loggingOut, setLoggingOut] = useState(false);

    useEffect(() => {

        let active = true;

        const checkAuthentication = async () => {

            try {

                const response = await fetch(
                    "http://localhost:8080/api/auth/me",
                    {
                        credentials: "include"
                    }
                );

                if (active) {
                    setIsLoggedIn(response.ok);
                }

            } catch (error) {

                console.error("Authentication check failed:", error);

                if (active) {
                    setIsLoggedIn(false);
                }

            } finally {

                if (active) {
                    setCheckingAuth(false);
                }

            }
        };

        checkAuthentication();

        return () => {
            active = false;
        };

    }, []);

    const handleLogout = async () => {

        if (loggingOut) return;

        setLoggingOut(true);

        try {

            await logoutUser();

            setIsLoggedIn(false);
            navigate("/home");

        } catch (error) {

            console.error("Logout failed:", error);
            alert("Unable to log out. Please try again.");

        } finally {

            setLoggingOut(false);

        }
    };

    const navigateToProtectedPage = (path) => {

        if (isLoggedIn) {
            navigate(path);
        } else {
            navigate("/login");
        }

    };

    const isHome = location.pathname === "/home";

    return (
        <aside className="sidebar">

            <nav className="sidebar-nav">

                <button
                    className={`sidebar-item ${isHome ? "active" : ""}`}
                    onClick={() => navigate("/home")}
                >
                    <FiHome />
                    <span>Home</span>
                </button>

                <button
                    className={`sidebar-item ${location.pathname === "/post-room" ? "active" : ""}`}
                    onClick={() => navigateToProtectedPage("/post-room")}
                    disabled={checkingAuth}
                >
                    <FiPlusSquare />
                    <span>Post a Room</span>
                </button>

                <button
                    className={`sidebar-item ${location.pathname === "/messages" ? "active" : ""}`}
                    onClick={() => navigateToProtectedPage("/messages")}
                    disabled={checkingAuth}
                >
                    <FiMessageSquare />
                    <span>Messages</span>
                </button>

                <button
                    className={`sidebar-item ${location.pathname === "/profile" ? "active" : ""}`}
                    onClick={() => navigateToProtectedPage("/profile")}
                    disabled={checkingAuth}
                >
                    <FiUser />
                    <span>Profile</span>
                </button>

            </nav>

            {!checkingAuth && (
                <div className="sidebar-auth">

                    {!isLoggedIn ? (
                        <>
                            <button
                                className={`sidebar-item ${location.pathname === "/login" ? "active" : ""}`}
                                onClick={() => navigate("/login")}
                            >
                                <FiLogIn />
                                <span>Login</span>
                            </button>

                            <button
                                className={`sidebar-item ${location.pathname === "/register" ? "active" : ""}`}
                                onClick={() => navigate("/register")}
                            >
                                <FiUserPlus />
                                <span>Register</span>
                            </button>
                        </>
                    ) : (
                        <button
                            className="sidebar-item"
                            onClick={handleLogout}
                            disabled={loggingOut}
                        >
                            <FiLogOut />
                            <span>
                                {loggingOut ? "Logging out..." : "Logout"}
                            </span>
                        </button>
                    )}

                </div>
            )}

        </aside>
    );
}

export default PublicSidebar;
