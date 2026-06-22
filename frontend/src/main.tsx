import ReactDOM from "react-dom/client";
import App from "./App";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./index.css";

// ✅ Crear el cliente de React Query
const queryClient = new QueryClient();

if (window.location.hostname.includes('ngrok-free.dev')) {
  const originalFetch = window.fetch;
  window.fetch = function(...args) {
    if (typeof args[1] === 'object' && args[1] && !args[1].headers) {
      args[1].headers = {};
    }
    if (typeof args[1] === 'object' && args[1]) {
      (args[1].headers as any)['ngrok-skip-browser-warning'] = 'true';
    } else if (typeof args[1] === 'undefined') {
      args[1] = { headers: { 'ngrok-skip-browser-warning': 'true' } };
    }
    return originalFetch.apply(this, args);
  };
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </QueryClientProvider>
);