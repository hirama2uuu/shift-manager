import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck2,
  Check,
  Clock3,
  LayoutGrid,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { useApp } from "../AppContext";
import { Badge, Card } from "../components/UI";
import { formatDate } from "../utils";

export function Home() {
  const { data } = useApp();
  const featured = data?.recruitments[0];
  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="eyebrow">
              <Sparkles size={15} />
              イベント運営を、もっと軽やかに
            </div>
            <h1>
              みんなの希望が、
              <br />
              <span>ぴったりのシフト</span>になる。
            </h1>
            <p>
              募集から希望の提出、シフト作成、公開まで。チームの予定をひとつの場所で、かんたんに。
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-lg" to="/recruitments">
                募集を探す <ArrowRight size={18} />
              </Link>
              <Link className="btn btn-white btn-lg" to="/admin">
                管理者として始める
              </Link>
            </div>
            <div className="hero-foot">
              <span>
                <Check size={15} />
                参加者はログイン不要
              </span>
              <span>
                <Check size={15} />
                スマホから希望を提出
              </span>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-visual-top">
              <span className="tiny-dot" />
              <span className="tiny-dot" />
              <span className="tiny-dot" />
              <span className="visual-label">SHIFT OVERVIEW</span>
            </div>
            <div className="visual-heading">
              <div>
                <small>今週のシフト</small>
                <strong>チームの予定をひと目で</strong>
              </div>
              <CalendarCheck2 size={22} />
            </div>
            <div className="visual-days">
              <span>MON</span>
              <span>TUE</span>
              <span>WED</span>
              <span>THU</span>
              <span>FRI</span>
            </div>
            <div className="visual-grid">
              {["受付", "会場案内", "ステージ"].map((label, i) => (
                <div className="visual-row" key={label}>
                  <b>{label}</b>
                  <span className={`visual-bar bar-${i}`} />
                  <span className={`visual-bar bar-alt-${i}`} />
                </div>
              ))}
            </div>
            <div className="visual-summary">
              <span className="visual-summary-icon">
                <UsersRound size={17} />
              </span>
              <span>
                <strong>希望をまとめて、最適な配置へ</strong>
                <small>チーム全員の予定を見やすく整理</small>
              </span>
              <Check size={17} />
            </div>
          </div>
        </div>
      </section>
      <section className="landing-section">
        <div className="section-heading center">
          <div className="section-kicker">HOW IT WORKS</div>
          <h2>シフトづくりを、シンプルに。</h2>
          <p>管理する人も、参加する人も。迷わず使える流れです。</p>
        </div>
        <div className="feature-grid">
          <Card className="feature-card">
            <div className="feature-icon violet">
              <LayoutGrid size={22} />
            </div>
            <span className="step-number">01 / 募集をつくる</span>
            <h3>必要な枠を設定</h3>
            <p>
              開催日、部署、必要人数をまとめて登録。複数の募集も並行して管理できます。
            </p>
          </Card>
          <Card className="feature-card">
            <div className="feature-icon blue">
              <Clock3 size={22} />
            </div>
            <span className="step-number">02 / 希望をあつめる</span>
            <h3>スマホでかんたん提出</h3>
            <p>
              参加者は時間帯をタップして選択。一緒に働きたい人も登録できます。
            </p>
          </Card>
          <Card className="feature-card">
            <div className="feature-icon green">
              <ShieldCheck size={22} />
            </div>
            <span className="step-number">03 / シフトを公開</span>
            <h3>確認して、共有</h3>
            <p>
              自動作成の結果を調整し、公開。全員がいつでも勤務予定を確認できます。
            </p>
          </Card>
        </div>
      </section>
      {featured && (
        <section className="featured-section">
          <div className="featured-panel">
            <div>
              <div className="section-kicker">NOW RECRUITING</div>
              <h2>参加できる募集をチェック</h2>
              <p>あなたに合う時間を選んで、チームに参加しましょう。</p>
            </div>
            <div className="featured-card">
              <div className="flex-between">
                <Badge status={featured.status} />
                <span className="muted small">
                  {formatDate(
                    data!.days.find(
                      (d) => d.recruitment_id === featured.recruitment_id,
                    )!.date,
                  )}{" "}
                  開催
                </span>
              </div>
              <h3>{featured.name}</h3>
              <p>{featured.description}</p>
              <Link className="text-link" to="/recruitments">
                募集を見る <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      )}
      <footer className="footer">
        © 2026 shiftly. デモ版 — データはこのブラウザに保存されます。
      </footer>
    </>
  );
}
