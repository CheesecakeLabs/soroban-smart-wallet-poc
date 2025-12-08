import axios from "axios";

const baseConfig = {
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
};

const http = axios.create(baseConfig);

export { http };
