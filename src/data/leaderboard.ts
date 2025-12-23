import { db } from "../utils/firebase";
import { collection, query, where, orderBy, limit, onSnapshot } from "firebase/firestore";

export function subscribeLeaderboard(level: string, top: number, cb: (rows: any[]) => void) {
  const ref = collection(db, "playerStats");
  const q = query(
    ref,
    where("level", "==", level),
    where("completed", "==", true),
    orderBy("score", "desc"),
    orderBy("timeRemaining", "desc"),
    orderBy("hintsUsed", "asc"),
    limit(top)
  );
  return onSnapshot(q, snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
}

