
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    headers: {
        "Content-Type": "application/json",
    },
    withCredentials: true,
    withXSRFToken: true,
    xsrfCookieName: "XSRF-TOKEN",
    xsrfHeaderName: "X-XSRF-TOKEN",
});

api.interceptors.request.use(async (config) => {
    const method = config.method?.toLowerCase();

    const requiresCsrf = ["post", "put", "patch", "delete"];

    if (requiresCsrf.includes(method)) {
        const csrfResponse = await api.get("/auth/csrf");

        config.headers = config.headers || {};

        config.headers[csrfResponse.data.headerName] =
            csrfResponse.data.token;
    }

    return config;
});

export const loginUser = async (loginData) => {
    const response = await api.post("/auth/login", loginData);
    return response.data;
};

export const logoutUser = async () => {
    const response = await api.delete("/auth/logout");
    return response.data;
};

export const registerUser = async (registerData) => {
    const response = await api.post("/auth/register", registerData);
    return response.data;
};

export const createRoom = async (roomData, images) => {
    const formData = new FormData();

    formData.append("roomTitle", roomData.roomTitle);
    formData.append("description", roomData.description);
    formData.append("location", roomData.location);
    formData.append("genderPreferrence", roomData.genderPreference);

    images.forEach((image) => {
        formData.append("roomPictures", image);
    });

    const response = await api.post("/post/room", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });

    return response.data;
};

export default api;
