import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CATEGORIES, CATEGORY_NAMES, inr, useBudget } from "@/lib/budget-store";
import { parseExpenseVoice, type VoiceParse } from "@/lib/voice-expense.functions";
import { blobToWavBase64 } from "@/lib/wav";
import { createVoiceSilenceDetector } from "@/lib/voice-silence";

const SILENCE_MS = 2000;
const SAMPLES = ["Spent 120 on chai and snacks", "ഓട്ടോയ്ക്ക് 80 രൂപ", "دفعت ٥٠ على القهوة"];
const MAX_MS = 12_000;
const btn =
  "flex-1 border px-3 py-4 font-mono text-xs uppercase tracking-[0.16em] transition-opacity hover:opacity-85";
const field = "w-full border border-border bg-background px-3 py-3 text-base text-foreground focus:border-primary focus:outline-none";

type Phase = "idle" | "listening" | "thinking";

export function VoiceExpensePanel({ onDone }: { onDone: () => void }) {
  const { addExpense, todayKey } = useBudget();
  const parse = useServerFn(parseExpenseVoice);
  const [phase, setPhase] = useState<Phase>("idle");
  const [status, setStatus] = useState("Tap the orb and speak");
  const [heard, setHeard] = useState("");
  const [result, setResult] = useState<VoiceParse | null>(null);
  const [manual, setManual] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [mAmt, setMAmt] = useState("");
  const [mCat, setMCat] = useState("");
  const [mSub, setMSub] = useState("");
  const [fromVoice, setFromVoice] = useState(false);
  const [saving, setSaving] = useState(false);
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
    micStream.current?.getTracks().forEach((t) => t.stop());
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

  const openManual = (prefill?: Partial<VoiceParse>, msg?: string | null) => {
    setResult(null);
    setMAmt(prefill?.amount != null ? String(prefill.amount) : "");
    setMCat(prefill?.category ?? "");
    setMSub(prefill?.subcategory ?? (prefill?.category ? "General" : ""));
    setNote(msg ?? null);
    setFromVoice(!!prefill);
    setManual(true);
  };

  const handle = async (payload: { audio: string } | { text: string }, automatic = false) => {
    setPhase("thinking");
    setStatus(automatic ? "Got it…" : "Understanding…");
    try {
      const r = await parse({ data: payload });
      setHeard(r.transcript ? `“${r.transcript}”` : "");
      setStatus("Tap the orb and speak");
      if (r.amount != null && r.category && r.confidence >= 0.6) {
        setManual(false);
        setNote(null);
        setResult(r);
      } else {
        const fallback =
          r.amount != null && !r.category ? `Got ${inr(r.amount)}. Choose a category.`
          : r.category && r.amount == null ? `Got ${r.category} › ${r.subcategory ?? "General"}. Enter the amount.`
          : "Sorry, I couldn't catch that. Please enter it below.";
        openManual(r, r.message ?? fallback);
      }
    } catch (e) {
      setStatus("Tap the orb and speak");
      const offline = typeof navigator !== "undefined" && !navigator.onLine;
      const msg = e instanceof Error && /limit/i.test(e.message) ? "You've reached today's voice limit." : offline ? "You're offline." : "Couldn't understand that right now.";
      openManual(undefined, `${msg} Enter it manually.`);
    } finally {
      setPhase("idle");
    }
  };

  const stopRecording = useRef<(reason: "manual" | "automatic" | "no-speech") => void>(() => {});
  const stop = () => stopRecording.current("manual");

  const start = async () => {
    if (starting.current) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      openManual(undefined, "Microphone is blocked.");
      return;
    }
    starting.current = true;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const context = new Ctx();
      audioContext.current = context;
      // Call resume synchronously in the orb's user gesture, before requesting the mic.
      await context.resume();
      if (!mounted.current) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      micStream.current = stream;
      if (!mounted.current) return;
      const source = context.createMediaStreamSource(stream);
      micSource.current = source;
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const detect = createVoiceSilenceDetector(SILENCE_MS);
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      let reason: "manual" | "automatic" | "no-speech" = "manual";
      rec.current = r;
      stopRecording.current = (nextReason) => {
        if (r.state !== "recording") return;
        reason = nextReason;
        if (nextReason !== "no-speech") {
          setPhase("thinking");
          setStatus(nextReason === "automatic" ? "Got it…" : "Understanding…");
        }
        r.stop();
        closeMicrophone();
      };
      r.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data);
      r.onstop = async () => {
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
          const audio = await blobToWavBase64(new Blob(chunks, { type: r.mimeType }));
          if (mounted.current) await handle({ audio }, reason === "automatic");
        } catch {
          if (!mounted.current) return;
          setPhase("idle");
          setStatus("Tap the orb and speak");
          openManual(undefined, "Couldn't understand that right now. Enter it manually.");
        }
      };
      r.start();
      const startedAt = performance.now();
      setResult(null);
      setHeard("");
      setPhase("listening");
      setStatus("Listening…");
      monitor.current = setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) sum += sample * sample;
        const decision = detect(performance.now() - startedAt, Math.sqrt(sum / samples.length));
        if (decision !== "continue") {
          stopRecording.current(decision === "no-speech" ? "no-speech" : "automatic");
        }
      }, 50);
      timer.current = setTimeout(() => stopRecording.current("automatic"), MAX_MS);
    } catch {
      closeMicrophone();
      if (mounted.current) {
        setPhase("idle");
        openManual(undefined, "Microphone is blocked.");
      }
    } finally {
      starting.current = false;
    }
  };

  const save = async (amount: number, category: string, sub: string, source: "voice" | "manual") => {
    setSaving(true);
    const ok = await addExpense({ amount, category, name: sub, date: todayKey, source });
    setSaving(false);
    if (!ok) return;
    setResult(null);
    setManual(false);
    setNote(null);
    setHeard("");
    setStatus(`Saved ${inr(amount)}. Add another?`);
  };

  const saveManual = () => {
    const a = Number(mAmt);
    if (!(a > 0) || !mCat) {
      setNote(fromVoice && note ? note : "Enter an amount and choose a category.");
      return;
    }
    void save(a, mCat, mSub || "General", fromVoice ? "voice" : "manual");
  };

  return (
    <section aria-label="Add expense by voice" className="border border-primary/40 bg-card p-6">
      <div className="flex flex-col items-center pt-4">
        <button
          type="button"
          aria-label="Start or stop listening"
          disabled={phase === "thinking"}
          onClick={() => (phase === "listening" ? stop() : void start())}
          className={`voice-orb h-28 w-28 rounded-full disabled:opacity-60 ${phase === "listening" ? "voice-orb-on" : ""}`}
        />
        <p aria-live="polite" className="mt-5 text-center font-serif text-2xl">{status}</p>
        <p aria-live="polite" className="min-h-[26px] text-center font-serif text-lg italic text-muted-foreground">{heard}</p>
      </div>
      <p className="label-mono mt-4 text-center text-muted-foreground">Say something like</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {SAMPLES.map((s) => (
          <button key={s} type="button" disabled={phase !== "idle"} onClick={() => { setHeard(`“${s}”`); void handle({ text: s }); }}
            className="rounded-full border border-border px-4 py-1.5 font-serif text-base hover:border-primary/60">
            {s}
          </button>
        ))}
      </div>

      {result && result.amount != null && result.category && (
        <div className="mt-5 border border-border bg-secondary/40 p-4">
          <p className="font-display text-4xl font-bold tracking-tight text-primary">{inr(result.amount)}</p>
          <p className="label-mono mt-1 text-muted-foreground">{result.category} › {result.subcategory ?? "General"}</p>
          {result.transcript && <p className="mt-1 font-serif italic text-muted-foreground">Heard: “{result.transcript}”</p>}
          <div className="mt-4 flex gap-3">
            <button type="button" disabled={saving} className={`${btn} border-primary bg-primary text-primary-foreground`}
              onClick={() => void save(result.amount!, result.category!, result.subcategory ?? "General", "voice")}>Save expense</button>
            <button type="button" className={`${btn} border-border`} onClick={() => openManual(result, null)}>Edit</button>
          </div>
        </div>
      )}

      <div className="mt-5 flex gap-3">
        <button type="button" className={`${btn} border-border`} onClick={() => openManual()}>Enter manually</button>
        <button type="button" className={`${btn} border-border`} onClick={onDone}>I’m done</button>
      </div>

      {manual && (
        <form className="mt-5 space-y-4 border-t border-border pt-4" onSubmit={(e) => { e.preventDefault(); saveManual(); }}>
          {note && <p className="font-serif text-lg text-destructive">{note}</p>}
          <label className="block"><span className="label-mono text-muted-foreground">Amount (₹)</span>
            <input className={`${field} mt-2`} type="number" inputMode="decimal" min="1" placeholder="0" value={mAmt} onChange={(e) => setMAmt(e.target.value)} />
          </label>
          <label className="block"><span className="label-mono text-muted-foreground">Category</span>
            <select className={`${field} mt-2`} value={mCat} onChange={(e) => { setMCat(e.target.value); setMSub(""); }}>
              <option value="">Choose category</option>
              {CATEGORY_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="block"><span className="label-mono text-muted-foreground">Sub-category</span>
            <select className={`${field} mt-2`} value={mSub} disabled={!mCat} onChange={(e) => setMSub(e.target.value)}>
              {!mCat ? <option value="">Choose category first</option> : (CATEGORIES[mCat] ?? []).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <button type="submit" disabled={saving} className={`${btn} w-full border-primary bg-primary text-primary-foreground`}>Save expense</button>
        </form>
      )}
    </section>
  );
}
