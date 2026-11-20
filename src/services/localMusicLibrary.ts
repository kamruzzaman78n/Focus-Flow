export interface LocalAudioTrack {
  id: string;
  name: string;
  type: string;
  size: number;
  addedAt: string;
}

export interface LocalMusicPlaylist {
  id: string;
  name: string;
  trackIds: string[];
  updatedAt: string;
}

interface StoredAudioTrack extends LocalAudioTrack {
  blob: Blob;
}

const DATABASE_NAME = 'focusflow-local-music';
const DATABASE_VERSION = 1;
const TRACK_STORE = 'tracks';
const PLAYLIST_STORE = 'playlists';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(TRACK_STORE)) {
        database.createObjectStore(TRACK_STORE, { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains(PLAYLIST_STORE)) {
        database.createObjectStore(PLAYLIST_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local music library.'));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Local music storage request failed.'));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('Local music storage transaction was aborted.'));
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('Local music storage transaction failed.'));
  });
}

function createId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function loadLocalMusicLibrary(): Promise<{
  tracks: LocalAudioTrack[];
  playlists: LocalMusicPlaylist[];
}> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction([TRACK_STORE, PLAYLIST_STORE], 'readonly');
    const trackRequest = transaction.objectStore(TRACK_STORE).getAll() as IDBRequest<
      StoredAudioTrack[]
    >;
    const playlistRequest = transaction.objectStore(PLAYLIST_STORE).getAll() as IDBRequest<
      LocalMusicPlaylist[]
    >;
    const [storedTracks, playlists] = await Promise.all([
      requestResult(trackRequest),
      requestResult(playlistRequest),
      transactionDone(transaction),
    ] as const);
    return {
      tracks: storedTracks.map(({ blob: _blob, ...track }) => track),
      playlists,
    };
  } finally {
    database.close();
  }
}

export async function addLocalAudioFiles(files: File[]): Promise<LocalAudioTrack[]> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(TRACK_STORE, 'readwrite');
    const store = transaction.objectStore(TRACK_STORE);
    const tracks = files.map((file) => ({
      id: createId(),
      name: file.name,
      type: file.type || 'audio/*',
      size: file.size,
      addedAt: new Date().toISOString(),
      blob: file,
    }));
    for (const track of tracks) store.add(track);
    await transactionDone(transaction);
    return tracks.map(({ blob: _blob, ...track }) => track);
  } finally {
    database.close();
  }
}

export async function getLocalAudioBlob(trackId: string): Promise<Blob | null> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(TRACK_STORE, 'readonly');
    const request = transaction.objectStore(TRACK_STORE).get(trackId) as IDBRequest<
      StoredAudioTrack | undefined
    >;
    const [track] = await Promise.all([requestResult(request), transactionDone(transaction)]);
    return track?.blob ?? null;
  } finally {
    database.close();
  }
}

export async function saveLocalMusicPlaylist(
  playlist: LocalMusicPlaylist
): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(PLAYLIST_STORE, 'readwrite');
    transaction.objectStore(PLAYLIST_STORE).put(playlist);
    await transactionDone(transaction);
  } finally {
    database.close();
  }
}

export async function removeLocalMusicPlaylist(playlistId: string): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(PLAYLIST_STORE, 'readwrite');
    transaction.objectStore(PLAYLIST_STORE).delete(playlistId);
    await transactionDone(transaction);
  } finally {
    database.close();
  }
}

export async function removeLocalAudioTrack(trackId: string): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction([TRACK_STORE, PLAYLIST_STORE], 'readwrite');
    const completed = transactionDone(transaction);
    transaction.objectStore(TRACK_STORE).delete(trackId);
    const playlistStore = transaction.objectStore(PLAYLIST_STORE);
    const playlistRequest = playlistStore.getAll() as IDBRequest<LocalMusicPlaylist[]>;
    playlistRequest.onsuccess = () => {
      for (const playlist of playlistRequest.result) {
        if (playlist.trackIds.includes(trackId)) {
          playlistStore.put({
            ...playlist,
            trackIds: playlist.trackIds.filter((id) => id !== trackId),
            updatedAt: new Date().toISOString(),
          });
        }
      }
    };
    await completed;
  } finally {
    database.close();
  }
}
