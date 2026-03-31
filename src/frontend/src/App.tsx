import { Toaster } from "@/components/ui/sonner";
import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";

export type Page = "dashboard" | "history";

export default function App() {
  const [page, setPage] = useState<Page>("dashboard");

  return (
    <div className="dark min-h-screen bg-background flex">
      <Sidebar currentPage={page} onNavigate={setPage} />
      <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {page === "dashboard" && <Dashboard />}
        {page === "history" && <History />}
      </div>
      <Toaster />
    </div>
  );
}
