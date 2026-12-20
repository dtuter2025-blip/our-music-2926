import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';

const VIEWER_ID_KEY = 'tyhs_viewer_id';
const LIKED_SONGS_KEY = 'tyhs_liked_songs';
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{8,64}$/;

export enum LikeOperationType {
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreLikeErrorInfo {
  error: string;
  operationType: LikeOperationType;
  path: string;
}

function logFirestoreLikeError(
  error: unknown,
  operationType: LikeOperationType,
  path: string
): void {
  const errInfo: FirestoreLikeErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
  };
  console.error('Firestore Like Error:', JSON.stringify(errInfo));
}

function generateViewerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `v_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  const randomPart = Math.random().toString(36).slice(2, 14);
  const timePart = Date.now().toString(36);
  return `v_${timePart}_${randomPart}`;
}

/**
 * Retrieve or create a stable browser/device visitor ID stored in localStorage.
 */
export function getOrCreateViewerId(): string {
  try {
    const existing = localStorage.getItem(VIEWER_ID_KEY);
    if (existing && VALID_ID_REGEX.test(existing)) {
      return existing;
    }
    const created = generateViewerId();
    localStorage.setItem(VIEWER_ID_KEY, created);
    return created;
  } catch {
    return generateViewerId();
  }
}

/**
 * Load cached liked song IDs from localStorage for instant UI hydration.
 */
export function getCachedLikedSongIds(): Set<string> {
  try {
    const raw = localStorage.getItem(LIKED_SONGS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

/**
 * Persist liked song IDs cache in localStorage.
 */
export function saveCachedLikedSongIds(ids: Set<string>): void {
  try {
    localStorage.setItem(LIKED_SONGS_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Verify server-side like status for the given song IDs using one-time getDoc reads.
 * Returns checked IDs split into liked vs. not liked, plus any IDs that failed to read.
 */
export async function fetchLikedStatusForSongs(
  songIds: string[],
  voterId: string
): Promise<{
  likedIds: string[];
  unlikedIds: string[];
  failedIds: string[];
}> {
  const likedIds: string[] = [];
  const unlikedIds: string[] = [];
  const failedIds: string[] = [];

  await Promise.all(
    songIds.map(async (songId) => {
      const path = `songs/${songId}/likes/${voterId}`;
      try {
        const snap = await getDoc(doc(db, 'songs', songId, 'likes', voterId));
        if (snap.exists()) {
          likedIds.push(songId);
        } else {
          unlikedIds.push(songId);
        }
      } catch (err) {
        logFirestoreLikeError(err, LikeOperationType.GET, path);
        failedIds.push(songId);
      }
    })
  );

  return { likedIds, unlikedIds, failedIds };
}

/**
 * Atomically toggle a visitor's single like on a song using a Firestore transaction.
 * Ensures each voterId can hold at most one like document per song and keeps likes >= 0.
 */
export async function toggleSongLikeTransaction(
  songId: string,
  voterId: string
): Promise<{ liked: boolean; likes: number }> {
  const songRef = doc(db, 'songs', songId);
  const likeRef = doc(db, 'songs', songId, 'likes', voterId);
  const path = `songs/${songId}/likes/${voterId}`;

  try {
    return await runTransaction(db, async (tx) => {
      // All reads must occur before any writes in Firestore transactions.
      const songSnap = await tx.get(songRef);
      const likeSnap = await tx.get(likeRef);

      if (!songSnap.exists()) {
        throw new Error('곡 정보를 찾을 수 없습니다.');
      }

      const rawLikes = songSnap.data().likes;
      const currentLikes =
        typeof rawLikes === 'number' && Number.isFinite(rawLikes) && rawLikes >= 0
          ? Math.floor(rawLikes)
          : 0;

      if (likeSnap.exists()) {
        const nextLikes = Math.max(0, currentLikes - 1);
        tx.delete(likeRef);
        tx.update(songRef, { likes: nextLikes });
        return { liked: false, likes: nextLikes };
      }

      const nextLikes = currentLikes + 1;
      tx.set(likeRef, { createdAt: serverTimestamp() });
      tx.update(songRef, { likes: nextLikes });
      return { liked: true, likes: nextLikes };
    });
  } catch (err) {
    logFirestoreLikeError(err, LikeOperationType.WRITE, path);
    throw err;
  }
}
