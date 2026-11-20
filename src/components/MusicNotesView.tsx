import React, { useState } from 'react';
import {
  BookOpen,
  Pause,
  Play,
  Plus,
  Save,
  Search,
  Trash2,
  Volume2,
} from 'lucide-react';
import { SOUND_TRACKS } from '../services/audioEngine';
import type { SoundTrackId } from '../services/audioEngine';
import type { LocalAudioTrack, LocalMusicPlaylist } from '../services/localMusicLibrary';
import type { RepeatMode } from './LocalMusicPlayer';
import { LocalMusicPlayer } from './LocalMusicPlayer';
import type { AppSettings, NoteEntry } from '../types/models';

const STUDIO_BANNER = '/src/assets/images/focus_sanctuary_banner_1794491250735.jpg';

interface MusicStudioViewProps {
  activeTrack: SoundTrackId | null;
  playing: boolean;
  volume: number;
  settings: AppSettings;
  localAudioName: string | null;
  localAudioPlaying: boolean;
  localAudioError: string | null;
  localTracks: LocalAudioTrack[];
  playlists: LocalMusicPlaylist[];
  activePlaylistId: string;
  currentTrackId: string | null;
  currentTime: number;
  duration: number;
  repeatMode: RepeatMode;
  onPlayTrack: (track: SoundTrackId) => void;
  onChooseFiles: (files: File[]) => void;
  onSelectLocalTrack: (trackId: string) => void;
  onToggleLocalPlayback: () => void;
  onPreviousTrack: () => void;
  onNextTrack: () => void;
  onSeekLocalTrack: (seconds: number) => void;
  onChangeRepeat: () => void;
  onToggleShuffle: () => void;
  onCreatePlaylist: (name: string) => void;
  onRenamePlaylist: (id: string, name: string) => void;
  onDeletePlaylist: (id: string) => void;
  onSelectPlaylist: (id: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onDeleteLocalTrack: (trackId: string) => void;
  onStopAudio: () => void;
  onChangeVolume: (vol: number) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export const MusicStudioView: React.FC<MusicStudioViewProps> = ({
  activeTrack,
  playing,
  volume,
  settings,
  localAudioName,
  localAudioPlaying,
  localAudioError,
  localTracks,
  playlists,
  activePlaylistId,
  currentTrackId,
  currentTime,
  duration,
  repeatMode,
  onPlayTrack,
  onChooseFiles,
  onSelectLocalTrack,
  onToggleLocalPlayback,
  onPreviousTrack,
  onNextTrack,
  onSeekLocalTrack,
  onChangeRepeat,
  onToggleShuffle,
  onCreatePlaylist,
  onRenamePlaylist,
  onDeletePlaylist,
  onSelectPlaylist,
  onAddToPlaylist,
  onDeleteLocalTrack,
  onStopAudio,
  onChangeVolume,
  onUpdateSettings,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Focus Music &amp; Soundscape Studio
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Royalty-free procedural Web Audio soundscapes synthesized locally with zero external
          streaming distractions
        </p>
      </div>

      {/* Studio Header Card */}
      <section className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 relative min-h-[220px] flex flex-col justify-end">
        {!imgError ? (
          <img
            src={STUDIO_BANNER}
            alt="Evening desk lamp and rain-streaked study window"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent" />

        <div className="relative p-6 flex flex-col md:flex-row md:items-end justify-between gap-6 text-white">
          <div className="space-y-1">
            <p className="text-xs text-indigo-300 font-medium">
              {localAudioPlaying && localAudioName
                ? `Now Playing · ${localAudioName}`
                : playing && activeTrack
                  ? `Now Playing · ${SOUND_TRACKS.find((t) => t.id === activeTrack)?.title}`
                  : 'Audio Engine Standby · Select any soundscape below'}
            </p>
            <h2 className="text-xl font-bold">Acoustic Masking for Deep Concentration</h2>
            <p className="text-xs text-slate-300 max-w-xl">
              Background playback continues smoothly while you switch across Tasks, Notes, or
              Pomodoro modules.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 bg-slate-950/80 border border-slate-800 px-4 py-3 rounded-xl">
            <div className="flex items-center gap-2.5">
              <Volume2 className="w-4 h-4 text-indigo-400 shrink-0" />
              <input
                type="range"
                min={0}
                max={100}
                value={volume}
                onChange={(e) => onChangeVolume(Number(e.target.value))}
                aria-label="Master studio volume"
                className="w-28 accent-indigo-500 cursor-pointer"
              />
              <span className="text-xs font-mono tabular-nums w-9 text-right">{volume}%</span>
            </div>

            {playing && (
              <button
                type="button"
                onClick={onStopAudio}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Pause Studio</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Soundscape Selection Grid */}
      <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Available Soundscapes
          </h2>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoPauseMusic}
              onChange={(e) => onUpdateSettings({ autoPauseMusic: e.target.checked })}
              className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
            />
            <span>Automatically pause audio when Pomodoro focus session completes</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoStartMusic}
              onChange={(e) => onUpdateSettings({ autoStartMusic: e.target.checked })}
              className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
            />
            <span>Start selected local song when a focus session begins</span>
          </label>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {SOUND_TRACKS.map((track) => {
            const isCurrent = playing && activeTrack === track.id;
            return (
              <div
                key={track.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {track.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{track.subtitle}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-500">
                    {track.character} · Ideal for {track.recommendedFor}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => (isCurrent ? onStopAudio() : onPlayTrack(track.id))}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-amber-600 hover:bg-amber-500 text-white'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`}
                >
                  {isCurrent ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play Track</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <LocalMusicPlayer
        tracks={localTracks}
        playlists={playlists}
        activePlaylistId={activePlaylistId}
        currentTrackId={currentTrackId}
        playing={localAudioPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        repeatMode={repeatMode}
        shuffle={settings.shuffleMusic}
        error={localAudioError}
        onChooseFiles={onChooseFiles}
        onSelectTrack={onSelectLocalTrack}
        onTogglePlayback={onToggleLocalPlayback}
        onPrevious={onPreviousTrack}
        onNext={onNextTrack}
        onSeek={onSeekLocalTrack}
        onChangeVolume={onChangeVolume}
        onChangeRepeat={onChangeRepeat}
        onToggleShuffle={onToggleShuffle}
        onCreatePlaylist={onCreatePlaylist}
        onRenamePlaylist={onRenamePlaylist}
        onDeletePlaylist={onDeletePlaylist}
        onSelectPlaylist={onSelectPlaylist}
        onAddToPlaylist={onAddToPlaylist}
        onDeleteTrack={onDeleteLocalTrack}
      />
    </div>
  );
};

interface NotesJournalViewProps {
  notes: NoteEntry[];
  onCreateNote: (data: {
    title: string;
    content: string;
    entryType: 'note' | 'journal';
    mood: string;
    tags: string;
  }) => void;
  onUpdateNote: (
    id: number,
    data: Partial<{ title: string; content: string; mood: string; tags: string }>
  ) => void;
  onDeleteNote: (id: number) => void;
}

export const NotesJournalView: React.FC<NotesJournalViewProps> = ({
  notes,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'note' | 'journal'>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(notes[0]?.id ?? null);

  const [draftTitle, setDraftTitle] = useState(notes[0]?.title ?? '');
  const [draftContent, setDraftContent] = useState(notes[0]?.content ?? '');
  const [draftType, setDraftType] = useState<'note' | 'journal'>(notes[0]?.entryType ?? 'note');
  const [draftMood, setDraftMood] = useState(notes[0]?.mood ?? 'Focused');
  const [draftTags, setDraftTags] = useState(notes[0]?.tags ?? '');
  const [creatingNew, setCreatingNew] = useState(notes.length === 0);

  const filteredNotes = notes.filter((n) => {
    if (filterType !== 'all' && n.entryType !== filterType) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const selectEntry = (entry: NoteEntry) => {
    setCreatingNew(false);
    setSelectedId(entry.id);
    setDraftTitle(entry.title);
    setDraftContent(entry.content);
    setDraftType(entry.entryType);
    setDraftMood(entry.mood);
    setDraftTags(entry.tags);
  };

  const startBlankEntry = (type: 'note' | 'journal') => {
    setCreatingNew(true);
    setSelectedId(null);
    setDraftType(type);
    setDraftTitle(
      type === 'journal'
        ? `Daily Study Reflection — ${new Date().toISOString().slice(0, 10)}`
        : ''
    );
    setDraftContent('');
    setDraftMood('Focused');
    setDraftTags('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    if (creatingNew || selectedId === null) {
      onCreateNote({
        title: draftTitle.trim(),
        content: draftContent,
        entryType: draftType,
        mood: draftMood,
        tags: draftTags,
      });
      setCreatingNew(false);
    } else {
      onUpdateNote(selectedId, {
        title: draftTitle.trim(),
        content: draftContent,
        mood: draftMood,
        tags: draftTags,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Notes &amp; Daily Study Journal
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Capture lecture syntheses, active-recall summaries, and evening reflections in SQLite
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => startBlankEntry('note')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Study Note</span>
          </button>
          <button
            type="button"
            onClick={() => startBlankEntry('journal')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>New Journal Reflection</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-4 p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes & reflections..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
            {(['all', 'note', 'journal'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`flex-1 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                  filterType === t
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t === 'all' ? 'All' : t === 'note' ? 'Notes' : 'Journal'}
              </button>
            ))}
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
            {filteredNotes.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No entries found.
              </p>
            ) : (
              filteredNotes.map((n) => {
                const active = !creatingNew && selectedId === n.id;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => selectEntry(n)}
                    className={`w-full text-left py-3 px-2.5 rounded-lg transition-colors cursor-pointer ${
                      active ? 'bg-indigo-50/70 dark:bg-indigo-950/40' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {n.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {n.entryType === 'journal' ? 'Journal' : 'Note'} · {n.mood} ·{' '}
                      {new Date(n.updatedAt).toLocaleDateString()}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Editor */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {creatingNew ? `Creating New ${draftType === 'journal' ? 'Journal Entry' : 'Study Note'}` : 'Editing Saved SQLite Entry'}
            </span>
            {!creatingNew && selectedId !== null && (
              <button
                type="button"
                onClick={() => {
                  onDeleteNote(selectedId);
                  startBlankEntry('note');
                }}
                className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Entry</span>
              </button>
            )}
          </div>

          <input
            type="text"
            required
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder="Entry title..."
            className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-base font-semibold text-slate-900 dark:text-slate-100"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Study Mood / Energy State
              </label>
              <select
                value={draftMood}
                onChange={(e) => setDraftMood(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="Focused">Focused</option>
                <option value="Calm">Calm</option>
                <option value="Energized">Energized</option>
                <option value="Reflective">Reflective</option>
                <option value="Fatigued">Fatigued — Needs Break</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Topics / Course Tags
              </label>
              <input
                type="text"
                value={draftTags}
                onChange={(e) => setDraftTags(e.target.value)}
                placeholder="Algorithms, SQLite, Thesis"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <textarea
            rows={11}
            value={draftContent}
            onChange={(e) => setDraftContent(e.target.value)}
            placeholder="Write lecture notes, key formulas, code insights, or daily reflections..."
            className="w-full p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm leading-relaxed text-slate-900 dark:text-slate-100"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save to SQLite</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
