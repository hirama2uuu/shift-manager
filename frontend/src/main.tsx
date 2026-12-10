import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppProvider } from "./AppContext";
import { AuthProvider } from "./AuthContext";
import { AdminGate } from "./components/AdminGate";
import { Layout } from "./components/Layout";
import { Home } from "./pages/Home";
import { Dashboard } from "./pages/Dashboard";
import { RecruitmentForm } from "./pages/RecruitmentForm";
import { Members } from "./pages/Members";
import { Recruitments } from "./pages/Recruitments";
import { AvailabilityPage } from "./pages/Availability";
import { ShiftEditor } from "./pages/ShiftEditor";
import { Published } from "./pages/Published";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/recruitments" element={<Recruitments />} />
              <Route
                path="/recruitments/:id/availability"
                element={<AvailabilityPage />}
              />
              <Route path="/recruitments/:id/published" element={<Published />} />
              <Route element={<AdminGate />}>
                <Route path="/admin" element={<Dashboard />} />
                <Route path="/admin/recruitments/new" element={<RecruitmentForm />} />
                <Route path="/admin/recruitments/:id/edit" element={<RecruitmentForm />} />
                <Route path="/admin/members" element={<Members />} />
                <Route path="/admin/shifts" element={<ShiftEditor />} />
              </Route>
              <Route path="*" element={<Home />} />
            </Route>
          </Routes>
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
