import os
from google import genai
from app.models.database import get_db_connection

def build_offline_fallback(prompt, mode, language):
    if language == 'bn':
        return f"""অফলাইন স্টাডি গাইড ({mode.upper()}):

আপনার প্রশ্ন/বিষয়: "{prompt}"

১. অগ্রাধিকার ভিত্তিক পরামর্শ:
• আপনার গুরুত্বপূর্ণ কোর্সওয়ার্ক দিয়ে ২৫ মিনিটের একটি Pomodoro সেশন শুরু করুন।
• কঠিন অংশগুলো ছোট ছোট ২৫ মিনিটের অংশে ভাগ করুন এবং Deep Focus Mode চালু রাখুন।

২. কার্যকর অধ্যয়ন কৌশল:
• Feynman Technique ব্যবহার করে জটিল সূত্র ও থিওরি সংক্ষেপে লিখে রিভিশন দিন।
• প্রতি ৪টি সেশনের পর ১৫ মিনিটের দীর্ঘ বিরতি নিন।"""

    return f"""Structured Study Guidance ({mode}):

Topic / Request: "{prompt}"

1. Immediate Priority Action:
- Start a 25-minute Pomodoro focus block on your highest-priority pending task.
- Break down multi-step concepts into core definitions and worked examples.

2. Recommended Study & Revision Method:
- Active recall: summarize what you learned without notes.
- Take 5-minute eye-rest intervals after every block and a 15-minute recovery break after 4 sessions."""

def ask_study_assistant(prompt, mode='explain', language='en'):
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key or api_key.strip() in ("", "YOUR_GEMINI_API_KEY_HERE", "MY_GEMINI_API_KEY"):
        return {
            "reply": build_offline_fallback(prompt, mode, language),
            "offlineFallback": True
        }

    try:
        client = genai.Client(api_key=api_key)
        lang_instruction = "Respond clearly and naturally in Bengali (বাংলা)." if language == 'bn' else "Respond clearly and concisely in structured English."
        sys_instruction = f"""You are the Focus Flow Academic Study Coach and Digital Wellness Advisor for university students.
{lang_instruction}
Current Coaching Action Mode: {mode}.
Ground guidance in Pomodoro pacing, active recall, spaced repetition, and digital wellness.
Keep output structured under 300 words."""

        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config={'system_instruction': sys_instruction}
        )
        return {
            "reply": response.text if response.text else build_offline_fallback(prompt, mode, language),
            "offlineFallback": False
        }
    except Exception as e:
        return {
            "reply": build_offline_fallback(prompt, mode, language),
            "offlineFallback": True,
            "notice": str(e)
        }
