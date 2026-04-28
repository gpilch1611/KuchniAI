import React from "react";
import { createRoot } from "react-dom/client";
import App from "./KuchniAI.jsx";

// Temporary compatibility adapter:
// legacy UI still uses window.storage (key/value API).
const mkStore = (prefix) => ({
  async get(key) {
    try {
      const value = window.localStorage.getItem(prefix + key);
      return value == null ? null : { value };
    } catch {
      return null;
    }
  },
  async set(key, value) {
    try {
      window.localStorage.setItem(prefix + key, value);
    } catch {}
  },
  async delete(key) {
    try {
      window.localStorage.removeItem(prefix + key);
    } catch {}
  }
});

if (!window.storage) {
  const shared = mkStore("kuchniai_shared__");
  const secure = mkStore("kuchniai_secure__");
  window.storage = {
    get(key, useSecure = false) {
      return (useSecure ? secure : shared).get(key);
    },
    set(key, value, useSecure = false) {
      return (useSecure ? secure : shared).set(key, value);
    },
    delete(key, useSecure = false) {
      return (useSecure ? secure : shared).delete(key);
    }
  };
}

window.__KUCHNIAI_CONFIG__ = window.__KUCHNIAI_CONFIG__ || {
  emailServiceId: "",
  emailTemplateId: "",
  emailPublicKey: "",
  anthropicApiKey: ""
};

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
