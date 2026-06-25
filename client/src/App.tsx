import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Sidebar } from "./components/Sidebar";
import { LookupPage } from "./routes/LookupPage";
import { HistoryPage } from "./routes/HistoryPage";
import { RunPage } from "./routes/RunPage";

const qc = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: false } } });

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <div className="flex h-screen w-full bg-white">
          <Sidebar />
          <Routes>
            <Route path="/" element={<Navigate to="/lookup" replace />} />
            <Route path="/lookup" element={<LookupPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/runs/:id" element={<RunPage />} />
            <Route path="*" element={<Navigate to="/lookup" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
