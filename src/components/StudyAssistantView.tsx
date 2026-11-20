import React, { useState } from 'react';
import { BookOpen, Globe, Send, WifiOff } from 'lucide-react';
import { api } from '../services/api';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  mode: string;
  content: string;
  offlineFallback?: boolean;
  timestamp: string;
}

interface StudyAssistantViewProps {
  language: 'en' | 'bn';
  onChangeLanguage: (lang: 'en' | 'bn') => void;
}

const ACTION_MODES = [
  {
    id: 'explain',
    labelEn: 'Explain Topic',
    labelBn: 'বিষয় ব্যাখ্যা করুন',
    sampleEn: 'Explain Dijkstra shortest-path relaxation and why negative edge weights break its greedy invariant.',
    sampleBn: 'Dijkstra অ্যালগরিদম কীভাবে কাজ করে এবং ঋণাত্মক ওয়েট থাকলে কেন এটি সঠিক ফলাফল দেয় না সহজ বাংলায় বুঝিয়ে দিন।',
  },
  {
    id: 'study-plan',
    labelEn: 'Generate Study Plan',
    labelBn: 'স্টাডি প্ল্যান তৈরি করুন',
    sampleEn: 'Create a 5-day Pomodoro study plan balancing JavaFX BSc project coding and Database exam preparation.',
    sampleBn: 'আগামী ৫ দিনের জন্য JavaFX প্রজেক্ট এবং Database পরীক্ষার প্রস্তুতির একটি Pomodoro স্টাডি রুটিন তৈরি করে দিন।',
  },
  {
    id: 'prioritize',
    labelEn: 'Prioritize My Tasks',
    labelBn: 'কাজের অগ্রাধিকার সাজান',
    sampleEn: 'Review my pending tasks and recommend which order I should tackle them today with break intervals.',
    sampleBn: 'আমার বাকি থাকা কাজগুলো বিশ্লেষণ করে আজ কোন ক্রমে পড়া উচিত এবং কখন বিরতি নেওয়া উচিত তা পরামর্শ দিন।',
  },
  {
    id: 'analyze',
    labelEn: 'Analyze Productivity',
    labelBn: 'উৎপাদনশীলতা বিশ্লেষণ',
    sampleEn: 'Analyze my weekly focus minutes and suggest how to improve deep work consistency without burnout.',
    sampleBn: 'আমার সাপ্তাহিক ফোকাস সময় বিশ্লেষণ করে ক্লান্তি ছাড়াই মনোযোগ বাড়ানোর উপায় বলুন।',
  },
  {
    id: 'revision',
    labelEn: 'Revision & Break Plan',
    labelBn: 'রিভিশন ও বিরতি পরিকল্পনা',
    sampleEn: 'Build a spaced-repetition revision checklist and healthy eye/posture break routine for a 3-hour study block.',
    sampleBn: '৩ ঘণ্টার অধ্যয়ন সেশনের জন্য Spaced Repetition রিভিশন কৌশল এবং চোখের বিশ্রামের নিয়মাবলী দিন।',
  },
];

export const StudyAssistantView: React.FC<StudyAssistantViewProps> = ({
  language,
  onChangeLanguage,
}) => {
  const [selectedMode, setSelectedMode] = useState<string>('explain');
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      role: 'assistant',
      mode: 'ready',
      content:
        language === 'bn'
          ? 'স্বাগতম! আমি আপনার Focus Flow স্টাডি কোচ। যেকোনো কঠিন বিষয় বুঝতে, স্টাডি প্ল্যান তৈরি করতে, কাজের অগ্রাধিকার সাজাতে বা রিভিশন রুটিন পেতে বাংলায় অথবা ইংরেজিতে প্রশ্ন করুন।'
          : 'Welcome to the Focus Flow Study Coach. Select a coaching mode below or ask any coursework question in English or বাংলা (Bangla) to generate structured explanations, study schedules, task priorities, or revision plans.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const sendPrompt = async (promptText: string, modeId: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      mode: modeId,
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userTurn]);
    setInput('');
    setLoading(true);
    setErrorMessage(null);

    try {
      const result = await api.askAssistant({
        prompt: trimmed,
        mode: modeId,
        language,
      });

      const replyTurn: ChatTurn = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        mode: modeId,
        content: result.reply,
        offlineFallback: result.offlineFallback,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, replyTurn]);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to reach Study Coach service. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {language === 'bn' ? 'স্মার্ট স্টাডি অ্যাসিস্ট্যান্ট' : 'Smart Study Assistant'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {language === 'bn'
              ? 'কঠিন বিষয় ব্যাখ্যা, স্টাডি প্ল্যান, কাজের অগ্রাধিকার এবং রিভিশন গাইড (বাংলা ও English)'
              : 'Coursework explanations, study plans, task prioritization, and wellness pacing in English & বাংলা'}
          </p>
        </div>

        {/* Language Segmented Switch */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 w-fit">
          <button
            type="button"
            onClick={() => onChangeLanguage('en')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
              language === 'en'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>English</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeLanguage('bn')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
              language === 'bn'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>বাংলা (Bangla)</span>
          </button>
        </div>
      </div>

      {/* Coaching Mode Buttons */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {ACTION_MODES.map((m) => {
            const active = selectedMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedMode(m.id);
                  setInput(language === 'bn' ? m.sampleBn : m.sampleEn);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {language === 'bn' ? m.labelBn : m.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversation Thread */}
      <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 min-h-[380px] max-h-[520px] overflow-y-auto">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-3xl rounded-xl px-4 py-3.5 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
              }`}
            >
              {msg.content}
            </div>
            <div className="flex items-center gap-2 mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{msg.role === 'user' ? 'You' : 'Study Coach'}</span>
              <span aria-hidden="true">·</span>
              <span>{msg.timestamp}</span>
              {msg.offlineFallback && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                    <WifiOff className="w-3 h-3" />
                    Offline Study Guide Mode
                  </span>
                </>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="max-w-xl rounded-xl p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="h-3.5 w-40 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            <div className="h-3 w-full bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            <div className="h-3 w-4/5 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {errorMessage}
          </div>
        )}
      </div>

      {/* Prompt Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt(input, selectedMode);
        }}
        className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            language === 'bn'
              ? 'এখানে আপনার অধ্যয়ন সংক্রান্ত প্রশ্ন বা বিষয় লিখুন...'
              : 'Ask a study question, paste a topic to explain, or request a revision plan...'
          }
          className="flex-1 px-4 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>{language === 'bn' ? 'পাঠান' : 'Ask Coach'}</span>
        </button>
      </form>
    </div>
  );
};
