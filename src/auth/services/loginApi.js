import axiosClient from "../../api/axiosClient";

export const loginApi = async ({ clientId, id, pass, sourceID }) => {
    const authRoute = import.meta.env.VITE_AUTH_ROUTE || "login";

    const response = await axiosClient.post(`/${authRoute}/login`, {
        clientId,
        id,
        pass,
        sourceID,
    });

    return response.data;
};