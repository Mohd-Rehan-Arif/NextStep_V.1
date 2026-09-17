import axios from "axios";
import { isDemo, resolveDemo } from "./demoData";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API,
  withCredentials: true,
});

// Resolve the platform's real adapter once so we can delegate to it outside demo mode.
const realAdapter = axios.getAdapter(axios.defaults.adapter);

// In demo mode, serve every request from static mocks — nothing hits the backend.
api.defaults.adapter = (config) => {
  if (isDemo()) {
    return new Promise((resolve) => {
      let data = {};
      try {
        data = resolveDemo(config);
      } catch (e) {
        data = {};
      }
      setTimeout(
        () => resolve({ data, status: 200, statusText: "OK", headers: {}, config, request: {} }),
        30
      );
    });
  }
  return realAdapter(config);
};

export default api;
