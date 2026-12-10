import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import { Notice } from "./UI";
import { useApp } from "../AppContext";
import { useAuth } from "../AuthContext";

export function Layout() {
  const location = useLocation();
  const { data, notice, clearNotice, isLoading, isSaving, loadError, refresh } = useApp();
  const { status, busy, signOut } = useAuth();
  const admin = location.pathname.startsWith("/admin");
  const adminSubpage = admin && location.pathname !== "/admin";
  const apiPublic = location.pathname === "/recruitments" ||
    (/^\/recruitments\/\d+\/availability$/.test(location.pathname) &&
      new URLSearchParams(location.search).get("demo") !== "1");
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
              {apiPublic ? "API読み取り" : admin && status === "signedIn" ? "ログイン済み・権限未確認" : "デモモード"}
            </span>
            <Link
              to={adminSubpage ? "/admin" : admin ? "/recruitments" : "/admin"}
              className={
                adminSubpage ? "topbar-link admin-return" : "topbar-link"
              }
            >
              {adminSubpage ? "管理画面" : admin ? "募集一覧" : "管理画面"}
              <ArrowUpRight size={15} />
            </Link>
            {admin && status === "signedIn" && (
              <button type="button" className="topbar-link auth-signout" onClick={() => void signOut()} disabled={busy}>
                ログアウト
              </button>
            )}
          </div>
        </div>
      </header>
      <div className={admin ? "admin-layout" : "public-layout"}>
        <main className={admin ? "main-content" : "public-content"}>
          {loadError && (
            <div className="warning-strip" role="alert">
              <span>最新情報を取得できませんでした：{loadError}</span>
              <button type="button" onClick={() => void refresh()}>再試行</button>
            </div>
          )}
          {isSaving && <div role="status" className="muted small">保存中…</div>}
          {isLoading && !data ? (
            <div className="page-container" role="status">読み込み中…</div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
      <Notice text={notice} onClose={clearNotice} />
    </div>
  );
}
