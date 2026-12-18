/* ===== COMENGage content: edit this file to add subjects, videos, quizzes ===== */

/* same two values as in auth.html (used by the chat box) */
const SUPABASE_URL = "https://YOUR-PROJECT.supabase.co";
const SUPABASE_KEY = "sb_publishable_YOUR_KEY";

/* names shown on the Creators page */
const CREATORS = ["Member 1", "Member 2", "Member 3", "Member 4"];

const S = (id, code, name, icon, extra = {}) => ({ id, code, name, icon, ...extra });

/* year -> semester -> subjects.  A subject gets
   videos: [{ id: "YOUTUBE_VIDEO_ID", title: "..." }]  -> opens in CPEskwela
   quiz:   [{ q, options: [..], answer: index }]        -> opens in COMPete   */
const CURRICULUM = {
  1: {
    "1st Semester": [
      S("math101", "MATH 101", "Differential Calculus", "📐", {
        videos: [],   /* paste YouTube IDs here */
        quiz: [
          { q: "In y = f(x), the input x is called the ______ variable.", answers: ["independent"] },   /* typed answer: no options */
          { q: "What is the domain of f(x) = √(x − 2)?", options: ["x ≤ 2", "x ≥ 2", "All real numbers", "x > 5"], answer: 1 },
          { q: "What is the derivative of x²?", options: ["x", "2x", "x²", "2"], answer: 1 },
          { q: "What is the derivative of a constant?", options: ["1", "The constant itself", "0", "Undefined"], answer: 2 },
          { q: "What is the limit of sin(x)/x as x approaches 0?", options: ["0", "1", "Infinity", "Does not exist"], answer: 1 }
        ]
      }),
      S("sci101", "SCI 101", "General Chemistry", "⚗️"),
      S("engg101", "ENGG 101", "Introduction to Engineering", "👷"),
      S("ged102", "GED 102", "Mathematics in the Modern World", "➗"),
      S("ged106", "GED 106", "Purposive Communication", "💬"),
      S("ged105", "GED 105", "Reading in the Philippine History", "🏛️"),
      S("ged101", "GED 101", "Understanding the Self", "🧠"),
      S("pe101", "PE 101", "Physical Fitness, Gymnastics and Aerobics", "🤸"),
      S("nstp111", "NSTP 111 CW", "Civic Welfare Training Service 1", "🌐")
    ],
    "2nd Semester": [],   /* add subjects with S(...) like above */
    "Summer": []
  },
  2: { "1st Semester": [], "2nd Semester": [] },
  3: { "1st Semester": [], "2nd Semester": [], "Summer": [] },
  4: { "1st Semester": [], "2nd Semester": [] }
};

function findSubject(id) {
  for (const y of Object.values(CURRICULUM))
    for (const list of Object.values(y)) { const s = list.find(x => x.id === id); if (s) return s; }
} 