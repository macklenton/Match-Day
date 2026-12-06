
import {
  collection,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";

import { db } from "./firebase";

// Fetch all matches from Firestore
export async function getMatches() {
  const matchesQuery = query(
    collection(db, "matches"),
    orderBy("date", "asc")
  );

  const snapshot = await getDocs(matchesQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }));
}

// Fetch all stadiums from Firestore
export async function getStadiums() {
  const snapshot = await getDocs(
    collection(db, "stadiums")
  );

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }));
}

// Fetch completed matches
export async function getCompletedMatches() {
  const matches = await getMatches();

  return matches.filter(
    (match) => match.status === "finished"
  );
}

// Fetch upcoming matches
export async function getUpcomingMatches() {
  const matches = await getMatches();

  return matches.filter(
    (match) => match.status === "scheduled"
  );
}
