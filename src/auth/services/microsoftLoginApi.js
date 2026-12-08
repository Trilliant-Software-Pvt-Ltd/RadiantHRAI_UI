import axios from "axios";

const microsoftBaseUrl =
  import.meta.env.VITE_API_BASE_URL_MICROSOFT.replace(/\/+$/, "");

const microsoftLoginClient = axios.create({
  baseURL: microsoftBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

export const microsoftLoginApi = async ({
  clientId,
  accessToken,
}) => {
  const response = await microsoftLoginClient.post(
    "/microsoft",
    { clientId },
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  return response.data;
};