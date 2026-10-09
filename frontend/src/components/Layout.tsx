import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  Menu,
  Settings2,
  Sparkles,
  UsersRound,
  X,
  ArrowUpRight,
} from "lucide-react";
import { Notice } from "./UI";
import { useApp } from "../AppContext";

const nav = [
  { to: "/admin", label: "ダッシュボード", icon: LayoutDashboard },
  { to: "/admin/recruitments/new", label: "募集を作成", icon: ClipboardList },
  { to: "/admin/members", label: "メンバー管理", icon: UsersRound },
  { to: "/admin/shifts", label: "シフト管理", icon: CalendarDays },
];
export function Layout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { notice, clearNotice } = useApp();
  const admin = location.pathname.startsWith("/admin");
  return (
    <div className="app-frame">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand" onClick={() => setOpen(false)}>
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
              to={admin ? "/recruitments" : "/admin"}
              className="topbar-link"
            >
              {admin ? "参加者ページ" : "管理者画面"} <ArrowUpRight size={15} />
            </Link>
            <button
              className="mobile-menu"
              onClick={() => setOpen(!open)}
              aria-label="メニュー"
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <div className={admin ? "admin-layout" : "public-layout"}>
        {admin && (
          <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
            <div className="sidebar-overline">WORKSPACE</div>
            <nav>
              {nav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/admin"}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `side-link ${isActive ? "side-link-active" : ""}`
                  }
                >
                  <item.icon size={18} />
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="sidebar-bottom">
              <div className="sidebar-help">
                <Sparkles size={18} />
                <div>
                  <strong>スムーズなシフト作成</strong>
                  <p>希望を集めて、配置をすばやく調整。</p>
                </div>
              </div>
              <div className="demo-user">
                <div className="avatar avatar-purple">管</div>
                <div>
                  <strong>デモ管理者</strong>
                  <span>認証は未接続です</span>
                </div>
                <Settings2 size={16} />
              </div>
            </div>
          </aside>
        )}
        <main className={admin ? "main-content" : "public-content"}>
          <Outlet />
        </main>
      </div>
      <Notice text={notice} onClose={clearNotice} />
    </div>
  );
}
