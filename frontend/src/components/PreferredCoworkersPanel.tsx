import { ChevronDown, HeartHandshake } from "lucide-react";
import { useState } from "react";
import type { Department, Member, PreferredCoworker, PreferredCoworkerName } from "../types";

type Props = {
  members: Member[];
  preferences: PreferredCoworker[];
  pendingNames: PreferredCoworkerName[];
  departments: Department[];
  onResolve: (wishId: number, targetMemberId: number) => void;
};

function PendingWish({ wish, source, members, departments, onResolve }: {
  wish: PreferredCoworkerName;
  source: Member;
  members: Member[];
  departments: Department[];
  onResolve: Props["onResolve"];
}) {
  const [targetId, setTargetId] = useState("");
  const candidates = members.filter((member) => member.member_id !== source.member_id);
  return (
    <div className="coworker-row coworker-pending-row">
      <span>{source.name}</span>
      <span aria-hidden="true">→</span>
      <span>{wish.name}</span>
      <em className="unregistered">未登録</em>
      {candidates.length > 0 && (
        <div className="coworker-resolve">
          <select aria-label={`${wish.name}の紐付け先`} value={targetId} onChange={(event) => setTargetId(event.target.value)}>
            <option value="">登録メンバーを選択</option>
            {candidates.map((member) => (
              <option key={member.member_id} value={member.member_id}>
                {member.name}・{departments.find((item) => item.department_id === member.department_id)?.name ?? "部署なし"}・ID {member.member_id}
              </option>
            ))}
          </select>
          <button type="button" disabled={!targetId} onClick={() => onResolve(wish.wish_id, Number(targetId))}>紐付け</button>
        </div>
      )}
    </div>
  );
}

export function PreferredCoworkersPanel({ members, preferences, pendingNames, departments, onResolve }: Props) {
  const byId = new Map(members.map((member) => [member.member_id, member]));
  const links = preferences.filter(
    (link) => byId.has(link.member_id) && byId.has(link.preferred_member_id),
  );
  const edges = new Set(
    links.map((link) => `${link.member_id}:${link.preferred_member_id}`),
  );
  const isMutual = (link: PreferredCoworker) =>
    edges.has(`${link.preferred_member_id}:${link.member_id}`);
  const pending = pendingNames.filter((wish) => byId.has(wish.member_id));

  return (
    <details className="coworker-panel">
      <summary>
        <HeartHandshake size={18} />
        <span>一緒に働きたい人</span>
        <small>{links.length + pending.length}件</small>
        <ChevronDown size={17} className="coworker-chevron" />
      </summary>
      <div className="coworker-content">
        {links.length > 0 && (
          <div className="coworker-list">
            {links.map((link) => (
              <div
                className="coworker-row"
                key={`${link.member_id}:${link.preferred_member_id}`}
              >
                <span>{byId.get(link.member_id)!.name}</span>
                <span aria-hidden="true">→</span>
                <span>{byId.get(link.preferred_member_id)!.name}</span>
                <em className={isMutual(link) ? "mutual" : "oneway"}>
                  {isMutual(link) ? "相互" : "片方向"}
                </em>
              </div>
            ))}
          </div>
        )}
        {pending.length > 0 && (
          <div className="coworker-pending-section">
            <h3>紐付けできていない人</h3>
            <div className="coworker-list">
              {pending.map((wish) => (
                <PendingWish key={wish.wish_id} wish={wish} source={byId.get(wish.member_id)!} members={members} departments={departments} onResolve={onResolve} />
              ))}
            </div>
          </div>
        )}
        {!links.length && !pending.length && (
          <p className="coworker-empty">希望関係はまだありません。</p>
        )}
      </div>
    </details>
  );
}
