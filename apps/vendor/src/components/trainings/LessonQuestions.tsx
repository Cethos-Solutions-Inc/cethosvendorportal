import { useCallback, useEffect, useState } from "react";
import { Loader2, MessageCircleQuestion, ThumbsDown, ThumbsUp, Users } from "lucide-react";
import {
  askLessonQuestion, listLessonQuestions, sendQuestionFeedback, voteSharedQuestion,
  type MyCourseQuestion, type SharedCourseQuestion,
} from "../../api/vendorTrainings";

// Questions under a lesson. The learner asks, the course tutor answers from the
// course material, and the Cethos team replies when the tutor cannot. A learner
// may tick "let other learners see this"; shared questions are shown without
// any author details and only after the team has approved them.
// Renders nothing until course questions are switched on for the training.

const SHARE_LABEL: Record<MyCourseQuestion["share_status"], string | null> = {
  private: null,
  pending: "Sharing with other learners: waiting for the Cethos team to approve",
  approved: "Shared with other learners (your name is not shown)",
  hidden: null,
};

function Answer({ text, by }: { text: string; by: "tutor" | "team" }) {
  return (
    <div className="mt-2 rounded-lg bg-gray-50 border border-gray-100 p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-teal-700 mb-1">
        {by === "team" ? "Answer from the Cethos team" : "Answer from the course tutor (AI)"}
      </div>
      <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">{text}</p>
    </div>
  );
}

export function LessonQuestions({ sessionToken, trainingId, lessonId }: { sessionToken: string; trainingId: string; lessonId: string }) {
  const [enabled, setEnabled] = useState(false);
  const [mine, setMine] = useState<MyCourseQuestion[]>([]);
  const [shared, setShared] = useState<SharedCourseQuestion[]>([]);
  const [text, setText] = useState("");
  const [share, setShare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await listLessonQuestions(sessionToken, trainingId, lessonId);
      setEnabled(res.success && res.enabled === true);
      setMine(res.mine ?? []);
      setShared(res.shared ?? []);
    } catch {
      setEnabled(false); // questions are an extra; never block the lesson
    }
  }, [sessionToken, trainingId, lessonId]);

  useEffect(() => {
    setEnabled(false); setMine([]); setShared([]); setText(""); setShare(false); setError(null);
    load();
  }, [load]);

  if (!enabled) return null;

  async function ask() {
    const q = text.trim();
    if (q.length < 5) { setError("Please write your question first."); return; }
    setBusy(true); setError(null);
    try {
      const res = await askLessonQuestion(sessionToken, trainingId, lessonId, q, share);
      if (!res.success || !res.question) throw new Error(res.message || "Your question could not be sent. Please try again.");
      setMine((m) => [res.question!, ...m]);
      setText(""); setShare(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your question could not be sent. Please try again.");
    }
    setBusy(false);
  }

  async function feedback(id: string, helpful: boolean) {
    const res = await sendQuestionFeedback(sessionToken, id, helpful).catch(() => null);
    if (res?.success && res.question) setMine((m) => m.map((x) => (x.id === id ? res.question! : x)));
  }

  async function vote(id: string, on: boolean) {
    const res = await voteSharedQuestion(sessionToken, id, on).catch(() => null);
    if (res?.success) setShared((s) => s.map((x) => (x.id === id ? { ...x, me_too: res.me_too ?? x.me_too, i_voted: res.i_voted === true } : x)));
  }

  return (
    <section className="mt-5 rounded-xl border border-gray-200 bg-white p-4 sm:p-5" aria-label="Questions about this lesson">
      <h3 className="flex items-center gap-2 font-semibold text-gray-900">
        <MessageCircleQuestion className="w-4 h-4 text-teal-600" /> Questions about this lesson
      </h3>
      <p className="mt-1 text-xs text-gray-500">
        The course tutor answers straight away from the course material. If it cannot, the Cethos team replies here and by email.
      </p>

      <div className="mt-3">
        <label htmlFor={`q-${lessonId}`} className="sr-only">Your question</label>
        <textarea
          id={`q-${lessonId}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1500}
          rows={3}
          placeholder="Type your question about this lesson"
          className="w-full rounded-lg border border-gray-300 p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-start gap-2 text-xs text-gray-600">
            <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="mt-0.5" />
            <span>Let other learners see this question and its answer. Your name is never shown.</span>
          </label>
          <button
            type="button"
            onClick={ask}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {busy ? "Getting your answer" : "Ask"}
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>

      {mine.length > 0 && (
        <div className="mt-5">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Your questions</h4>
          <ul className="mt-2 space-y-4">
            {mine.map((q) => (
              <li key={q.id}>
                <p className="text-sm font-medium text-gray-900">{q.question}</p>
                {q.answer && <Answer text={q.answer} by={q.answered_by} />}
                {q.waiting_for_team && <p className="mt-1 text-xs text-amber-700">Waiting for a reply from the Cethos team.</p>}
                {q.answered_by === "tutor" && q.status === "answered" && !q.waiting_for_team && (
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-gray-500">
                    <span>Was this helpful?</span>
                    <button type="button" onClick={() => feedback(q.id, true)} aria-pressed={q.helpful === true} className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 ${q.helpful === true ? "border-teal-500 text-teal-700" : "border-gray-200"}`}>
                      <ThumbsUp className="w-3 h-3" /> Yes
                    </button>
                    <button type="button" onClick={() => feedback(q.id, false)} aria-pressed={q.helpful === false} className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 ${q.helpful === false ? "border-amber-500 text-amber-700" : "border-gray-200"}`}>
                      <ThumbsDown className="w-3 h-3" /> No, ask the team
                    </button>
                  </div>
                )}
                {SHARE_LABEL[q.share_status] && <p className="mt-1 text-xs text-gray-500">{SHARE_LABEL[q.share_status]}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {shared.length > 0 && (
        <div className="mt-5">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
            <Users className="w-3.5 h-3.5" /> Questions from other learners
          </h4>
          <ul className="mt-2 space-y-4">
            {shared.map((q) => (
              <li key={q.id}>
                <p className="text-sm font-medium text-gray-900">{q.question}</p>
                <Answer text={q.answer} by={q.answered_by} />
                <button type="button" onClick={() => vote(q.id, !q.i_voted)} aria-pressed={q.i_voted} className={`mt-1.5 rounded border px-2 py-0.5 text-xs ${q.i_voted ? "border-teal-500 text-teal-700" : "border-gray-200 text-gray-500"}`}>
                  I had this question too{q.me_too > 0 ? ` (${q.me_too})` : ""}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
