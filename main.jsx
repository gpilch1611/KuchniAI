import React from "react";
import { createRoot } from "react-dom/client";
import { OverlayDepthProvider } from "./src/contexts/OverlayDepthContext.jsx";

const isDev = import.meta.env.DEV;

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

class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    if (!isDev && typeof console !== 'undefined' && console.error) {
      console.error(error, info?.componentStack);
    }
  }
  render() {
    if (this.state.error) {
      const msg = this.state.error?.message || 'unknown error';
      return (
        <div style={{padding:16,fontFamily:'system-ui,sans-serif',color:'#f66',whiteSpace:'pre-wrap'}}>
          {isDev ? `DEBUG_REACT_ERROR: ${msg}` : `Something went wrong: ${msg}`}
        </div>
      );
    }
    return this.props.children;
  }
}

import("./KuchniAI.jsx")
  .then(({ default: App }) => {
    createRoot(document.getElementById("root")).render(
      <React.StrictMode>
        <RootErrorBoundary>
          <OverlayDepthProvider>
            <App />
          </OverlayDepthProvider>
        </RootErrorBoundary>
      </React.StrictMode>
    );
  })
  .catch((err) => {
    console.error('APP_IMPORT_ERROR', err);
    try {
      const root = document.getElementById('root');
      if (root) root.innerHTML = `<pre style="white-space:pre-wrap;color:#f66;padding:16px;font-family:system-ui,sans-serif">${isDev ? 'DEBUG_IMPORT_ERROR' : 'Could not load app'}: ${String(err?.message||'unknown')}</pre>`;
    } catch {}
  });
