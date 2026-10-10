import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import { Notice } from "./UI";
import { useApp } from "../AppContext";

export function Layout() {
  const location = useLocation();
  const { notice, clearNotice } = useApp();
  const admin = location.pathname.startsWith("/admin");
  const adminSubpage = admin && location.pathname !== "/admin";
  return (
    <div className="app-frame">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <CalendarDays size={21} strokeWidth={2.5} />
            </span>
            <span>
              shiftly<span className="brand-period">.</span>
            </span>
          </Link>
          <div className="topbar-right">
            <span className="demo-pill">
              <span />
              デモモード
            </span>
            <Link
              to={adminSubpage ? "/admin" : admin ? "/recruitments" : "/admin"}
              className={
                adminSubpage ? "topbar-link admin-return" : "topbar-link"
              }
            >
              {adminSubpage ? "管理画面" : admin ? "デモ募集" : "管理画面"}
              <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </header>
      <div className={admin ? "admin-layout" : "public-layout"}>
        <main className={admin ? "main-content" : "public-content"}>
          <Outlet />
        </main>
      </div>
      <Notice text={notice} onClose={clearNotice} />
    </div>
  );
}
