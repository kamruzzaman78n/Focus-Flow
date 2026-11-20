import React, { useState } from 'react';
import {
  ListMusic,
  Music2,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import type { LocalAudioTrack, LocalMusicPlaylist } from '../services/localMusicLibrary';

export type RepeatMode = 'off' | 'all' | 'one';

interface LocalMusicPlayerProps {
  tracks: LocalAudioTrack[];
  playlists: LocalMusicPlaylist[];
  activePlaylistId: string;
  currentTrackId: string | null;
  playing: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  repeatMode: RepeatMode;
  shuffle: boolean;
  error: string | null;
  onChooseFiles: (files: File[]) => void;
  onSelectTrack: (trackId: string) => void;
  onTogglePlayback: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onChangeVolume: (volume: number) => void;
  onChangeRepeat: () => void;
  onToggleShuffle: () => void;
  onCreatePlaylist: (name: string) => void;
  onRenamePlaylist: (id: string, name: string) => void;
  onDeletePlaylist: (id: string) => void;
  onSelectPlaylist: (id: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onDeleteTrack: (trackId: string) => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function LocalMusicPlayer({
  tracks,
  playlists,
  activePlaylistId,
  currentTrackId,
  playing,
  currentTime,
  duration,
  volume,
  repeatMode,
  shuffle,
  error,
  onChooseFiles,
  onSelectTrack,
  onTogglePlayback,
  onPrevious,
  onNext,
  onSeek,
  onChangeVolume,
  onChangeRepeat,
  onToggleShuffle,
  onCreatePlaylist,
  onRenamePlaylist,
  onDeletePlaylist,
  onSelectPlaylist,
  onAddToPlaylist,
  onDeleteTrack,
}: LocalMusicPlayerProps) {
  const [playlistName, setPlaylistName] = useState('');
  const [editingPlaylistId, setEditingPlaylistId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [trackToAddId, setTrackToAddId] = useState('');
  const currentTrack = tracks.find((track) => track.id === currentTrackId) ?? null;
  const activePlaylist = playlists.find((playlist) => playlist.id === activePlaylistId) ?? null;
  const visibleTracks = activePlaylist
    ? activePlaylist.trackIds
        .map((id) => tracks.find((track) => track.id === id))
        .filter((track): track is LocalAudioTrack => Boolean(track))
    : tracks;
  const availableTracks = activePlaylist
    ? tracks.filter((track) => !activePlaylist.trackIds.includes(track.id))
    : [];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex items-center gap-2">
            <Music2 className="h-5 w-5 text-indigo-500" />
            <h2 className="text-base font-semibold">Your local music</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Audio files stay in this browser&apos;s local IndexedDB storage; they are never uploaded.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500">
          <Upload className="h-4 w-4" />
          Add songs
          <input
            type="file"
            multiple
            accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac"
            className="sr-only"
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              if (files.length > 0) onChooseFiles(files);
              event.currentTarget.value = '';
            }}
          />
        </label>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(300px,0.85fr)]">
        <div className="min-w-0 rounded-xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 p-5 text-white">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <Music2 className="h-7 w-7 text-indigo-300" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] uppercase tracking-[0.18em] text-indigo-200">
                {playing ? 'Now playing' : 'Ready when you are'}
              </p>
              <p className="mt-1 truncate text-sm font-semibold">
                {currentTrack?.name ?? 'Choose music stored on your device'}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <input
              type="range"
              min={0}
              max={Math.max(duration, 1)}
              step={1}
              value={Math.min(currentTime, duration || 0)}
              onChange={(event) => onSeek(Number(event.target.value))}
              disabled={!currentTrack || duration <= 0}
              aria-label="Track playback progress"
              className="w-full accent-indigo-400 disabled:opacity-40"
            />
            <div className="flex justify-between font-mono text-[10px] text-slate-300">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrevious}
                disabled={tracks.length === 0}
                aria-label="Previous song"
                className="rounded-full p-2 text-slate-200 hover:bg-white/10 disabled:opacity-40"
              >
                <SkipBack className="h-4 w-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={onTogglePlayback}
                disabled={!currentTrack}
                aria-label={playing ? 'Pause song' : 'Play song'}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-indigo-950 transition-transform hover:scale-105 disabled:opacity-40"
              >
                {playing ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={tracks.length === 0}
                aria-label="Next song"
                className="rounded-full p-2 text-slate-200 hover:bg-white/10 disabled:opacity-40"
              >
                <SkipForward className="h-4 w-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={onChangeRepeat}
                aria-label={`Repeat ${repeatMode}`}
                title={`Repeat: ${repeatMode}`}
                className={`rounded-lg p-2 ${repeatMode === 'off' ? 'text-slate-400' : 'bg-white/10 text-indigo-200'}`}
              >
                <Repeat className="h-4 w-4" />
                <span className="ml-1 text-[9px] uppercase">{repeatMode}</span>
              </button>
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-pressed={shuffle}
                aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
                title={shuffle ? 'Shuffle on' : 'Shuffle off'}
                className={`rounded-lg p-2 ${shuffle ? 'bg-white/10 text-indigo-200' : 'text-slate-400 hover:text-white'}`}
              >
                <Shuffle className="h-4 w-4" />
              </button>
            </div>

            <label className="flex items-center gap-2 text-slate-200">
              <Volume2 className="h-4 w-4" />
              <input
                type="range"
                min={0}
                max={100}
                value={volume}
                onChange={(event) => onChangeVolume(Number(event.target.value))}
                aria-label="Local music volume"
                className="w-24 accent-indigo-300"
              />
            </label>
          </div>
          {error && <p role="alert" className="mt-3 text-xs text-rose-300">{error}</p>}
        </div>

        <div className="min-w-0 space-y-3">
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const cleanName = playlistName.trim();
              if (!cleanName) return;
              onCreatePlaylist(cleanName);
              setPlaylistName('');
            }}
          >
            <input
              value={playlistName}
              onChange={(event) => setPlaylistName(event.target.value)}
              maxLength={60}
              placeholder="New playlist name"
              aria-label="New playlist name"
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="submit"
              disabled={!playlistName.trim()}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-40 dark:bg-slate-800 dark:text-slate-200"
            >
              <Plus className="h-3.5 w-3.5" /> Create
            </button>
          </form>

          {playlists.length > 0 && (
            <div className="flex items-center gap-2">
              <ListMusic className="h-4 w-4 shrink-0 text-slate-400" />
              <select
                value={activePlaylistId}
                onChange={(event) => onSelectPlaylist(event.target.value)}
                aria-label="Select playlist"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="">All songs</option>
                {playlists.map((playlist) => (
                  <option key={playlist.id} value={playlist.id}>{playlist.name}</option>
                ))}
              </select>
              {activePlaylist && (
                <>
                  <button
                    type="button"
                    title="Rename playlist"
                    aria-label="Rename playlist"
                    onClick={() => {
                      setEditingPlaylistId(activePlaylist.id);
                      setEditingName(activePlaylist.name);
                    }}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Delete playlist"
                    aria-label="Delete playlist"
                    onClick={() => {
                      onDeletePlaylist(activePlaylist.id);
                      onSelectPlaylist('');
                    }}
                    className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          )}

          {activePlaylist && availableTracks.length > 0 && (
            <div className="flex gap-2">
              <select
                value={trackToAddId}
                onChange={(event) => setTrackToAddId(event.target.value)}
                aria-label="Choose song to add to playlist"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="">Choose a song to add</option>
                {availableTracks.map((track) => (
                  <option key={track.id} value={track.id}>{track.name}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={!trackToAddId}
                onClick={() => {
                  if (trackToAddId) onAddToPlaylist(activePlaylist.id, trackToAddId);
                  setTrackToAddId('');
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" /> Add song
              </button>
            </div>
          )}

          {editingPlaylistId && (
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (editingName.trim()) onRenamePlaylist(editingPlaylistId, editingName.trim());
                setEditingPlaylistId(null);
              }}
            >
              <input
                autoFocus
                value={editingName}
                onChange={(event) => setEditingName(event.target.value)}
                maxLength={60}
                aria-label="Rename playlist"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
              <button type="submit" className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white">
                Save
              </button>
            </form>
          )}

          <div className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2 dark:border-slate-800">
            {visibleTracks.length === 0 ? (
              <div className="px-3 py-6 text-center">
                <Music2 className="mx-auto h-6 w-6 text-slate-400" />
                <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  {tracks.length === 0 ? 'Your local library is empty' : 'This playlist has no songs'}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Add MP3, WAV, M4A, OGG, AAC, or FLAC audio files to begin.
                </p>
              </div>
            ) : (
              visibleTracks.map((track) => (
                <div
                  key={track.id}
                  className={`group flex min-w-0 items-center gap-2 rounded-lg px-2 py-2 ${track.id === currentTrackId ? 'bg-indigo-50 dark:bg-indigo-950/50' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'}`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTrack(track.id)}
                    aria-label={`Select ${track.name}`}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-500 dark:bg-slate-800">
                      {track.id === currentTrackId && playing
                        ? <Pause className="h-3.5 w-3.5" />
                        : <Play className="h-3.5 w-3.5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium">{track.name}</span>
                      <span className="text-[10px] text-slate-500">
                        {Math.max(1, Math.round(track.size / 1024))} KB
                      </span>
                    </span>
                  </button>
                  {activePlaylistId && !activePlaylist?.trackIds.includes(track.id) && (
                    <button
                      type="button"
                      title="Add to playlist"
                      aria-label={`Add ${track.name} to playlist`}
                      onClick={() => onAddToPlaylist(activePlaylistId, track.id)}
                      className="rounded p-1.5 text-slate-400 hover:text-indigo-600"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {!activePlaylistId && playlists.length > 0 && (
                    <select
                      defaultValue=""
                      aria-label={`Add ${track.name} to a playlist`}
                      onChange={(event) => {
                        if (event.target.value) onAddToPlaylist(event.target.value, track.id);
                        event.target.value = '';
                      }}
                      className="max-w-24 rounded bg-transparent text-[10px] text-slate-500"
                    >
                      <option value="">+ playlist</option>
                      {playlists.map((playlist) => (
                        <option key={playlist.id} value={playlist.id}>{playlist.name}</option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    title="Remove from local library"
                    aria-label={`Remove ${track.name}`}
                    onClick={() => onDeleteTrack(track.id)}
                    className="rounded p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
