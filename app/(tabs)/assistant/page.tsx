"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowUp, Copy, RotateCcw, Sparkles, Square } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { areaCenter, measureFrom } from "@/lib/geo";
import { ASSISTANT_LIMITS, buildContext, cleanDashes, suggestionsFor, type ChatTurn } from "@/lib/assistant";
import styles from "./assistant.module.css";

const STORE = "flatmate:assistant";

type Problem = { error: string; message: string } | null;

/** Plain text with "- " lists, which is all the assistant is asked to write. */
function Reply({ text }: { text: string }) {
  const blocks: { list: boolean; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    const item = /^\s*[-*•]\s+/.test(line);
    if (!line.trim()) {
      blocks.push({ list: false, lines: [] });
      continue;
    }
    const last = blocks[blocks.length - 1];
    if (last && last.list === item && last.lines.length) last.lines.push(item ? line.replace(/^\s*[-*•]\s+/, "") : line);
    else blocks.push({ list: item, lines: [item ? line.replace(/^\s*[-*•]\s+/, "") : line] });
  }
  return (
    <>
      {blocks
        .filter((b) => b.lines.length)
        .map((b, i) =>
          b.list ? (
            <ul key={i}>
              {b.lines.map((l, j) => (
                <li key={j}>{l}</li>
              ))}
            </ul>
          ) : (
            <p key={i}>{b.lines.join("\n")}</p>
          ),
        )}
    </>
  );
}

export default function AssistantPage() {
  const app = useApp();
  const { profile, role, toast } = app;
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem>(null);
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "[]");
      if (Array.isArray(saved)) setTurns(saved);
    } catch {}
  }, []);
  useEffect(() => {
    if (!busy) sessionStorage.setItem(STORE, JSON.stringify(turns));
    end.current?.scrollIntoView({ block: "end", behavior: busy ? "auto" : "smooth" });
  }, [turns, busy]);
  useEffect(() => () => abort.current?.abort(), []);

  const suggestions = useMemo(() => suggestionsFor(role, profile.area), [role, profile.area]);

  async function ask(text: string) {
    const q = text.trim().slice(0, ASSISTANT_LIMITS.chars);
    if (!q || busy) return;
    // Keep the last complete exchanges, starting on a user turn.
    let history = [...turns, { role: "user" as const, text: q }];
    while (history.length > ASSISTANT_LIMITS.turns) history = history.slice(2);
    setTurns([...history, { role: "assistant", text: "" }]);
    setDraft("");
    setProblem(null);
    setBusy(true);
    const ctl = new AbortController();
    abort.current = ctl;

    const context = buildContext({
      profile,
      role,
      room: app.room,
      candidates: measureFrom(areaCenter(profile.area), app.candidates),
      matches: app.matches,
      household: app.household,
    });

    let reply = "";
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, context }),
        signal: ctl.signal,
      });
      if (!res.ok || !res.body) {
        const p = (await res.json().catch(() => null)) as Problem;
        setProblem(p ?? { error: "unknown", message: "Something went wrong. Try again." });
        setTurns(history.slice(0, -1));
        setDraft(q);
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += dec.decode(value, { stream: true });
        const shown = cleanDashes(reply);
        setTurns([...history, { role: "assistant", text: shown }]);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setProblem({ error: "network", message: "Could not reach the assistant. Check your connection." });
    } finally {
      setBusy(false);
      abort.current = null;
      setTurns((t) => {
        const last = t[t.length - 1];
        // Drop an empty answer so the conversation can continue cleanly.
        return last?.role === "assistant" && !last.text.trim() ? t.slice(0, -2) : t;
      });
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    ask(draft);
  }
  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      ask(draft);
    }
  }
  function reset() {
    abort.current?.abort();
    setTurns([]);
    setProblem(null);
    sessionStorage.removeItem(STORE);
    input.current?.focus();
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied");
    } catch {
      toast("Could not copy");
    }
  }

  const empty = turns.length === 0;

  return (
    <main className={`view w-md ${styles.page}`}>
      <div className={styles.head}>
        <div>
          <h1>
            Ask <em>FlatMate</em>
          </h1>
          <p className="sub">Help with rooms, flatmates and house money, using what is in your app.</p>
        </div>
        {!empty && (
          <button type="button" className={styles.reset} onClick={reset}>
            <RotateCcw size={16} aria-hidden />
            New chat
          </button>
        )}
      </div>

      {empty && (
        <section className={styles.hero} aria-label="Suggestions">
          <span className={styles.spark} aria-hidden>
            <Sparkles size={22} />
          </span>
          <h2 className="h2">
            What can I <em>help</em> with?
          </h2>
          <div className={styles.suggest}>
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => ask(s)}>
                {s}
              </button>
            ))}
          </div>
        </section>
      )}

      <ol className={styles.log} aria-live="polite" aria-busy={busy}>
        {turns.map((t, i) =>
          t.role === "user" ? (
            <li key={i} className={styles.me}>
              <span className="sr-only">You: </span>
              {t.text}
            </li>
          ) : (
            <li key={i} className={styles.bot}>
              <span className={styles.botIcon} aria-hidden>
                <Sparkles size={14} />
              </span>
              <div className={styles.botBody}>
                <span className="sr-only">FlatMate: </span>
                {t.text ? (
                  <Reply text={t.text} />
                ) : (
                  <span className={styles.typing} role="status">
                    <i />
                    <i />
                    <i />
                    <span className="sr-only">Thinking</span>
                  </span>
                )}
                {t.text && !(busy && i === turns.length - 1) && (
                  <button type="button" className={styles.copy} onClick={() => copy(t.text)}>
                    <Copy size={14} aria-hidden />
                    Copy
                  </button>
                )}
              </div>
            </li>
          ),
        )}
      </ol>

      {problem && (
        <div className={styles.problem} role="alert">
          <b>{problem.error === "not_connected" ? "The assistant is not switched on yet" : "No answer this time"}</b>
          <span>{problem.message}</span>
          {problem.error === "not_connected" && process.env.NODE_ENV === "development" && (
            <span className={styles.dev}>Developer note: add ANTHROPIC_API_KEY to .env.local and restart npm run dev.</span>
          )}
        </div>
      )}
      <div ref={end} />

      <form className={styles.composer} onSubmit={submit}>
        <label htmlFor="ask" className="sr-only">
          Ask FlatMate
        </label>
        <textarea
          id="ask"
          ref={input}
          rows={1}
          value={draft}
          maxLength={ASSISTANT_LIMITS.chars}
          placeholder={role === "seeker" ? "Ask about rooms, rent or your flat" : "Ask about flatmates, rent or your flat"}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKey}
        />
        {busy ? (
          <button type="button" className={styles.send} onClick={() => abort.current?.abort()} aria-label="Stop answer">
            <Square size={16} fill="currentColor" aria-hidden />
          </button>
        ) : (
          <button type="submit" className={styles.send} disabled={!draft.trim()} aria-label="Send">
            <ArrowUp size={20} aria-hidden />
          </button>
        )}
      </form>
      <p className={styles.note}>Answers come from AI and can be wrong. Check rent and money details before you pay.</p>
    </main>
  );
}
