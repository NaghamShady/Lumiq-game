import React, { useEffect, useState } from "react";
import { subscribeLeaderboard } from "../data/leaderboard";

export default function Leaderboard({ level, top = 10 }: { level: string; top?: number }) {
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => subscribeLeaderboard(level, top, setRows), [level, top]);

  return (
    <div className="p-4 rounded-xl bg-black/40 text-white border border-white/10">
      <h3 className="text-lg font-semibold mb-3">Leaderboard — {level}</h3>
      {rows.length === 0 ? (
        <div className="py-6 opacity-70 text-center">No scores yet. Be the first!</div>
      ) : (
        <ol className="divide-y divide-white/10">
          {rows.map((r, i) => (
            <li key={r.id} className="py-2 grid grid-cols-12 gap-2">
              <div className="col-span-1 text-cyan-300 text-center font-bold">{i + 1}</div>
              <div className="col-span-5 truncate">{r.playerName ?? r.playerId}</div>
              <div className="col-span-2 text-right tabular-nums">{r.score}</div>
              <div className="col-span-2 text-right tabular-nums">{r.timeRemaining}s</div>
              <div className="col-span-2 text-right tabular-nums">{r.accuracy}%</div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

