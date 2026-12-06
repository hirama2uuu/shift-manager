import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Link2, ShieldCheck } from "lucide-react";

export function Home() {
  return (
    <div className="simple-home">
      <main className="simple-home-main">
        <div className="simple-home-title">
          <span className="simple-home-symbol">
            <CalendarDays size={27} />
          </span>
          <span className="availability-kicker">SHIFT MANAGER</span>
          <h1>シフト管理</h1>
        </div>
        <div className="simple-home-options">
          <section className="simple-home-card">
            <span className="simple-home-card-icon">
              <ShieldCheck size={24} />
            </span>
            <h2>管理者</h2>
            <Link to="/admin" className="btn btn-primary">
              管理画面へ <ArrowRight size={17} />
            </Link>
          </section>
          <section className="simple-home-card">
            <span className="simple-home-card-icon blue">
              <Link2 size={24} />
            </span>
            <h2>参加者</h2>
            <Link to="/recruitments" className="btn btn-secondary">
              デモ募集を見る <ArrowRight size={17} />
            </Link>
          </section>
        </div>
        <small>架空のデータでお試しください。入力はこのブラウザに保存されます。</small>
      </main>
    </div>
  );
}
