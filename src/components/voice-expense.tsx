import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CATEGORIES, CATEGORY_NAMES, inr, useBudget } from "@/lib/budget-store";
import { moneyInput, parseMoneyInput, sanitizeMoneyInput } from "@/lib/money";
import { parseExpenseVoice, type VoiceParse } from "@/lib/voice-expense.functions";
import { blobToWavBase64 } from "@/lib/wav";
import { createVoiceSilenceDetector } from "@/lib/voice-silence";
import { AppIcon, CategoryIcon } from "./app-icons";
import { VoiceShortcutGuide } from "./voice-shortcut-guide";
import { ExpenseEntryDatePicker } from "./expense-entry-date-picker";
import { expenseEntryDate, isAllowedExpenseDate } from "@/lib/expense-entry-date";
import { todayIn } from "@/lib/timezone";
import { format } from "date-fns";
import { hasDuplicateExpense } from "@/lib/expense-duplicate";

const SILENCE_MS = 2000;
const SAMPLES = ["Spent 120 on chai and snacks", "ഓട്ടോയ്ക്ക് 80 രൂപ", "دفعت ٥٠ على القهوة"];
const MAX_MS = 12_000;

type Phase = "idle" | "listening" | "thinking";

export function VoiceExpensePanel({ onDone }: { onDone: () => void }) {
  const { addExpense, removeExpense, expenses, mode, todayKey, timezone, cloud } = useBudget();
  const parse = useServerFn(parseExpenseVoice);
  const [phase, setPhase] = useState<Phase>("idle");
  const [status, setStatus] = useState("Tap the orb and speak");
  const [heard, setHeard] = useState("");
  const [result, setResult] = useState<VoiceParse | null>(null);
  const [manual, setManual] = useState(false);
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [dateOpen, setDateOpen] = useState(false);
  const previousToday = useRef(todayKey);
  const [note, setNote] = useState<string | null>(null);
  const [mAmt, setMAmt] = useState("");
  const [mCat, setMCat] = useState("");
  const [mSub, setMSub] = useState("");
  const [fromVoice, setFromVoice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [duplicate, setDuplicate] = useState<{ amount: number; category: string; date: string } | null>(null);
  const amountRef = useRef<HTMLInputElement | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const monitor = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const micStream = useRef<MediaStream | null>(null);
  const micSource = useRef<MediaStreamAudioSourceNode | null>(null);
  const mounted = useRef(true);
  const starting = useRef(false);

  const closeMicrophone = () => {
    if (timer.current) clearTimeout(timer.current);
    if (monitor.current) clearInterval(monitor.current);
    timer.current = null;
    monitor.current = null;
    micSource.current?.disconnect();
    micSource.current = null;
    micStream.current?.getTracks().forEach((track) => track.stop());
    micStream.current = null;
    const context = audioContext.current;
    audioContext.current = null;
    if (context && context.state !== "closed") void context.close().catch(() => {});
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (rec.current) rec.current.onstop = null;
      if (rec.current?.state === "recording") rec.current.stop();
      closeMicrophone();
    };
  }, []);

  useEffect(() => {
    if (manual && fromVoice && !mAmt) amountRef.current?.focus();
  }, [manual, fromVoice, mAmt]);

  useEffect(() => {
    const oldToday = previousToday.current;
    setDuplicate(null);
    setSelectedDate((date) => date === oldToday ? todayKey : date);
    previousToday.current = todayKey;
  }, [todayKey]);

  useEffect(() => { setDuplicate(null); }, [mode]);

  const openManual = (prefill?: Partial<VoiceParse>, msg?: string | null) => {
    setDuplicate(null);
    setResult(null);
    setMAmt(prefill?.amount != null ? moneyInput(prefill.amount) : "");
    setMCat(prefill?.category ?? "");
    setMSub(prefill?.subcategory ?? (prefill?.category ? "General" : ""));
    setNote(msg ?? null);
    setFromVoice(Boolean(prefill));
    setManual(true);
    setPhase("idle");
  };

  const handle = async (payload: { audio: string } | { text: string }, automatic = false) => {
    if (!cloud) {
      openManual(undefined, "Sign in to use voice parsing, or enter the expense manually here.");
      return;
    }
    setPhase("thinking");
    setStatus(automatic ? "Got it…" : "Understanding…");
    try {
      const parsed = await parse({ data: { ...payload, timezone } });
      if (parsed.date) {
        if (isAllowedExpenseDate(parsed.date, todayIn(timezone))) setSelectedDate(parsed.date);
        else toast.error("Choose today or a past date.");
      }
      setHeard(parsed.transcript ? `“${parsed.transcript}”` : "");
      if (parsed.amount != null || parsed.category) {
        setResult(parsed);
        setManual(false);
        setNote(null);
        setStatus("Got it");
      } else {
        openManual(parsed, parsed.message ?? "Sorry, I couldn't catch that. Please enter it below.");
      }
    } catch (error) {
      const offline = typeof navigator !== "undefined" && !navigator.onLine;
      const message = error instanceof Error && /limit/i.test(error.message)
        ? "You've reached today's voice limit."
        : offline
          ? "You're offline."
          : "Couldn't understand that right now.";
      openManual(undefined, `${message} Enter it manually.`);
    } finally {
      setPhase("idle");
    }
  };

  const stopRecording = useRef<(reason: "manual" | "automatic" | "no-speech") => void>(() => {});
  const stop = () => stopRecording.current("manual");

  const start = async () => {
    if (starting.current) return;
    if (!cloud) {
      openManual(undefined, "Sign in to use voice parsing, or enter the expense manually here.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      openManual(undefined, "Microphone is blocked.");
      return;
    }
    starting.current = true;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const context = new Ctx();
      audioContext.current = context;
      await context.resume();
      if (!mounted.current) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      micStream.current = stream;
      const source = context.createMediaStreamSource(stream);
      micSource.current = source;
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const detect = createVoiceSilenceDetector(SILENCE_MS);
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream);
      let reason: "manual" | "automatic" | "no-speech" = "manual";
      rec.current = recorder;
      stopRecording.current = (nextReason) => {
        if (recorder.state !== "recording") return;
        reason = nextReason;
        if (nextReason !== "no-speech") {
          setPhase("thinking");
          setStatus(nextReason === "automatic" ? "Got it…" : "Understanding…");
        }
        recorder.stop();
        closeMicrophone();
      };
      recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data);
      recorder.onstop = async () => {
        closeMicrophone();
        rec.current = null;
        if (!mounted.current) return;
        if (reason === "no-speech") {
          setPhase("idle");
          setStatus("Tap the orb and speak");
          openManual(undefined, "Didn't hear anything.");
          return;
        }
        try {
          const audio = await blobToWavBase64(new Blob(chunks, { type: recorder.mimeType }));
          if (mounted.current) await handle({ audio }, reason === "automatic");
        } catch {
          if (!mounted.current) return;
          openManual(undefined, "Couldn't understand that right now. Enter it manually.");
        }
      };
      recorder.start();
      const startedAt = performance.now();
      setResult(null);
      setHeard("");
      setManual(false);
      setPhase("listening");
      setStatus("Listening…");
      monitor.current = setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) sum += sample * sample;
        const decision = detect(performance.now() - startedAt, Math.sqrt(sum / samples.length));
        if (decision !== "continue") stopRecording.current(decision === "no-speech" ? "no-speech" : "automatic");
      }, 50);
      timer.current = setTimeout(() => stopRecording.current("automatic"), MAX_MS);
    } catch {
      closeMicrophone();
      if (mounted.current) openManual(undefined, "Microphone is blocked.");
    } finally {
      starting.current = false;
    }
  };

  const saveManual = async (allowDuplicate = false, voiceDraft?: VoiceParse) => {
    if (saving) return;
    if (!isAllowedExpenseDate(selectedDate, todayIn(timezone))) {
      setNote("Choose today or a past date.");
      return;
    }
    const amount = voiceDraft ? voiceDraft.amount ?? 0 : parseMoneyInput(mAmt) ?? 0;
    const category = voiceDraft ? voiceDraft.category ?? "" : mCat;
    const subcategory = voiceDraft ? voiceDraft.subcategory ?? "General" : mSub || "General";
    if (!(amount > 0) || !category) {
      if (voiceDraft) { openManual(voiceDraft); return; }
      setNote(fromVoice && note ? note : "Enter an amount and choose a category.");
      return;
    }
    const candidate = { amount, category, date: selectedDate };
    if (!allowDuplicate && hasDuplicateExpense(expenses, candidate)) {
      if (voiceDraft) openManual(voiceDraft);
      setDuplicate(candidate);
      return;
    }
    setSaving(true);
    const id = await addExpense({ ...candidate, name: subcategory, source: voiceDraft || fromVoice ? "voice" : "manual" });
    setSaving(false);
    if (!id) return;
    toast.success(`${inr(amount)} added to ${category}`, {
      duration: 4500,
      action: { label: "Undo", onClick: () => removeExpense(id) },
    });
    setResult(null);
    setDuplicate(null);
    setManual(false);
    setNote(null);
    setHeard("");
    setFromVoice(false);
    setMAmt("");
    setMCat("");
    setMSub("");
    setStatus(`Saved ${inr(amount)}. Add another?`);
  };

  return (
    <section aria-label="Add expense by voice" className="voice-panel rounded-[26px] border border-primary/40 bg-card p-4">
      <ExpenseEntryDatePicker value={selectedDate} today={todayKey} timezone={timezone} open={dateOpen}
        onOpenChange={setDateOpen} onChange={(date) => { setDuplicate(null); setSelectedDate(date); }} disabled={phase !== "idle" || saving} />
      {!dateOpen && !manual && (
        <div className="py-2 text-center">
          <button
            type="button"
            aria-label="Start or stop listening"
            disabled={phase === "thinking"}
            onClick={() => (phase === "listening" ? stop() : void start())}
            className={`voice-orb mx-auto block h-[150px] w-[150px] rounded-full disabled:opacity-60 ${phase === "listening" ? "voice-orb-on" : ""}`}
          />
          <h2 aria-live="polite" className="mb-3 mt-6 font-display text-[26px] font-semibold">{status}</h2>
          {heard && <p aria-live="polite" className="font-display text-sm text-muted-foreground">{heard}</p>}

          {result ? (
            <>
              <div className="my-4 flex flex-wrap justify-center gap-2">
                {result.amount != null ? <span className="rounded-full bg-primary px-3 py-2 font-display text-[13px] font-semibold text-primary-foreground">{inr(result.amount)}</span> : <span className="rounded-full border border-dashed border-destructive px-3 py-2 font-display text-[13px] text-destructive">Amount?</span>}
                {result.category ? <span className="rounded-full bg-primary px-3 py-2 font-display text-[13px] font-semibold text-primary-foreground">{result.category}</span> : <span className="rounded-full border border-dashed border-destructive px-3 py-2 font-display text-[13px] text-destructive">Category?</span>}
                {result.category && <span className="rounded-full bg-primary px-3 py-2 font-display text-[13px] font-semibold text-primary-foreground">{result.subcategory ?? "General"}</span>}
              </div>
              {(!result.category || result.amount == null) && <p className="mb-3 font-display text-xs text-muted-foreground">Some details are missing. You can fill them in next.</p>}
              <button type="button" disabled={saving} onClick={() => void saveManual(false, result)} className="w-full rounded-full bg-primary px-4 py-3.5 font-display text-[15px] font-bold text-primary-foreground disabled:opacity-50">{saving ? "Saving…" : "Save"}</button>
              <div className="mt-2.5 flex gap-2.5">
                <button type="button" onClick={() => { setResult(null); setHeard(""); void start(); }} className="flex-1 rounded-full border border-border px-4 py-3 font-display text-sm font-semibold">Try again</button>
                <button type="button" onClick={() => openManual()} className="flex-1 rounded-full border border-border px-4 py-3 font-display text-sm font-semibold">Enter manually</button>
              </div>
            </>
          ) : (
            <>
              <p className="label-mono mb-3 mt-1 text-muted-foreground">Say something like</p>
              <div className="mb-4 flex flex-wrap justify-center gap-2">
                {SAMPLES.map((sample) => <button key={sample} type="button" disabled={phase !== "idle"} onClick={() => { setHeard(`“${sample}”`); void handle({ text: sample }); }} className="rounded-full border border-border bg-background px-3 py-2 font-display text-[13px] hover:border-primary">{sample}</button>)}
              </div>
              <p className="label-mono my-4 text-muted-foreground">Or</p>
              <button type="button" onClick={() => openManual()} className="flex w-full items-center justify-center gap-2 rounded-[18px] border border-primary bg-primary/10 px-4 py-3.5 font-display text-[15px] font-bold text-primary"><AppIcon name="kb" className="h-[21px] w-[21px]" />Enter manually</button>
            </>
          )}

          <div className="mt-4 flex items-center justify-between">
            <button type="button" onClick={onDone} className="px-0.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Close</button>
            <button type="button" onClick={() => setShortcutOpen((value) => !value)} className="px-0.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Add to home screen</button>
          </div>
        </div>
      )}

      {!dateOpen && manual && (
        <form className="pt-2" onSubmit={(event) => { event.preventDefault(); void saveManual(); }} noValidate>
          <button type="button" onClick={() => { setManual(false); setResult(null); setNote(null); }} className="mb-3 flex w-full items-center gap-3 rounded-[18px] border border-border bg-background p-3 text-left">
            <span className="voice-orb voice-orb-small h-11 w-11 rounded-full" /><span className="flex-1"><strong className="block font-display text-sm">Add by voice</strong><span className="font-display text-xs text-muted-foreground">Tap the orb and speak</span></span><AppIcon name="mic" className="h-5 w-5 text-primary" />
          </button>
          {note && <p role="alert" className="mb-3 rounded-xl bg-destructive/10 p-3 font-display text-xs leading-relaxed text-destructive">{note}</p>}
          <label className="block font-display text-[13px] font-semibold">Amount{selectedDate !== todayKey && expenseEntryDate(selectedDate) && ` · ${format(expenseEntryDate(selectedDate)!, "d MMM")}`}
            <input ref={amountRef} aria-label="Amount" className={`mt-2 w-full rounded-[14px] border bg-background px-3.5 py-3 font-display text-2xl font-bold text-foreground outline-none placeholder:text-muted-foreground/50 ${fromVoice && !mAmt ? "border-destructive" : "border-border"}`} type="text" inputMode="decimal" placeholder="0" value={mAmt} onChange={(event) => { setDuplicate(null); setMAmt(sanitizeMoneyInput(event.target.value)); }} />
          </label>
          <p className={`mb-2 mt-5 font-display text-[13px] font-semibold ${fromVoice && !mCat ? "text-destructive" : ""}`}>Category{!mCat && <span className="font-normal text-muted-foreground"> · pick one</span>}</p>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_NAMES.map((category) => <button key={category} type="button" onClick={() => { setDuplicate(null); setMCat(category); setMSub(""); }} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 font-display text-[13px] ${mCat === category ? "border-primary bg-primary font-semibold text-primary-foreground" : fromVoice && !mCat ? "border-destructive/60 text-muted-foreground" : "border-border bg-background"}`}><CategoryIcon category={category} className="h-4 w-4" />{category}</button>)}
          </div>
          {mCat && (
            <div className="mt-5">
              <p className="mb-2 font-display text-[13px] font-semibold">Sub-category</p>
              <div className="flex flex-wrap gap-2">{(CATEGORIES[mCat] ?? []).map((subcategory) => <button key={subcategory} type="button" onClick={() => { setDuplicate(null); setMSub(subcategory); }} className={`rounded-full border px-3 py-2 font-display text-[13px] ${mSub === subcategory ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-border bg-background"}`}>{subcategory}</button>)}</div>
            </div>
          )}
          {duplicate ? (
            <div className="mt-6">
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2.5 text-left text-warning">
                <AppIcon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="min-w-0 font-display text-xs leading-relaxed">Looks like you already added this: {inr(duplicate.amount)} · {duplicate.category} · {format(expenseEntryDate(duplicate.date)!, "d MMM")}. Add anyway?</p>
              </div>
              <div className="mt-3 flex gap-2.5">
                <button type="button" disabled={saving} onClick={() => setDuplicate(null)} className="flex-1 rounded-full border border-border px-4 py-3 font-display text-sm font-semibold disabled:opacity-50">Cancel</button>
                <button type="button" disabled={saving} onClick={() => void saveManual(true)} className="flex-1 rounded-full bg-primary px-4 py-3 font-display text-sm font-bold text-primary-foreground disabled:opacity-50">{saving ? "Saving…" : "Add anyway"}</button>
              </div>
            </div>
          ) : <button type="submit" disabled={saving} className="mt-6 w-full rounded-full bg-primary px-4 py-3.5 font-display text-[15px] font-bold text-primary-foreground disabled:opacity-50">{saving ? "Saving…" : "Save"}</button>}
        </form>
      )}

      {!dateOpen && shortcutOpen && <div className="responsive-overlay mt-5 border-t border-border pt-4 text-left"><div className="responsive-overlay-card"><button type="button" onClick={() => setShortcutOpen(false)} className="overlay-close font-mono text-xs text-muted-foreground">Close</button><VoiceShortcutGuide /></div></div>}
    </section>
  );
}
