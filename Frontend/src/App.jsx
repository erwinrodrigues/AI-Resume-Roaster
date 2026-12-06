import { useEffect, useState } from "react";
import api, { signInWithGitHub, signOut } from "./api";

const MIN_LENGTH = 200;

export default function App() {
  const [user, setUser] = useState(null);
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

  const length = resumeText.trim().length;
  const canSubmit = Boolean(file) || length >= MIN_LENGTH;

  useEffect(() => {
    let cancelled = false;

    async function loadSession() {
      try {
        const { data } = await api.get("/api/auth/session");
        if (!cancelled) setUser(data?.user?.id ? data.user : null);
      } catch {
        if (!cancelled) setUser(null);
      }
    }

    loadSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setHistory([]);
      return;
    }

    let cancelled = false;

    async function loadHistory() {
      try {
        const { data } = await api.get("/api/history");
        if (!cancelled) setHistory(data.history ?? []);
      } catch {
        if (!cancelled) setHistory([]);
      }
    }

    loadHistory();
    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!user || !canSubmit || loading) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const payload = new FormData();
      if (file) payload.append("resume", file);
      if (resumeText.trim()) payload.append("resumeText", resumeText.trim());

      const { data } = await api.post("/api/roast", payload);
      setResult(data);
      const historyResponse = await api.get("/api/history");
      setHistory(historyResponse.data.history ?? []);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to generate a roast.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-svh bg-night font-sans text-slate-100">
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-5 py-16">
        <header className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <p className="text-sm font-semibold tracking-wide text-accent uppercase">
              Resume review, with teeth
            </p>
            {user ? (
              <button
                type="button"
                onClick={signOut}
                className="rounded-full border border-slate-600 px-4 py-2 text-sm text-slate-200"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={signInWithGitHub}
                className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-950"
              >
                Sign in with GitHub
              </button>
            )}
          </div>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            AI Resume Roaster
          </h1>
          <p className="text-lg text-slate-300">
            A short roast, then three fixes you can actually use.
          </p>
          <p className="max-w-xl text-slate-400">
            Upload your resume PDF. Signed-in roasts are saved to your history.
          </p>
          {user?.email ? (
            <p className="text-sm text-slate-400">Signed in as {user.email}</p>
          ) : null}
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-3xl border border-slate-700 bg-panel p-5 shadow-sm sm:p-7"
        >
          <label htmlFor="resume-file" className="text-sm font-medium text-slate-300">
            Resume PDF
          </label>
          <input
            id="resume-file"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="block w-full text-sm text-slate-300 file:mr-4 file:rounded-full file:border-0 file:bg-accent file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
          />
          <label htmlFor="resume" className="text-sm font-medium text-slate-300">
            Or paste text
          </label>
          <textarea
            id="resume"
            value={resumeText}
            onChange={(event) => setResumeText(event.target.value)}
            placeholder="Paste resume text if you do not have a PDF..."
            rows={8}
            className="min-h-40 w-full resize-y rounded-2xl border border-slate-600 bg-field px-4 py-3 text-base leading-relaxed text-slate-100 outline-none transition placeholder:text-slate-400 focus:border-accent"
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-400">
              {file ? file.name : `${length} / ${MIN_LENGTH} characters`}
            </p>
            <button
              type="submit"
              disabled={!user || !canSubmit || loading}
              className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
            >
              {loading ? "Roasting..." : "Roast My Resume"}
            </button>
          </div>
          {!user ? (
            <p className="text-sm text-slate-400">Sign in to roast a resume.</p>
          ) : null}
          {error ? <p className="text-sm text-red-400">{error}</p> : null}
        </form>

        {result ? (
          <section className="animate-fade-in rounded-3xl border border-slate-700 bg-panel p-5 shadow-sm sm:p-7">
            <h2 className="text-lg font-semibold text-white">Your roast</h2>
            <p className="mt-3 whitespace-pre-wrap leading-relaxed text-slate-300">
              {result.roast}
            </p>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-slate-300">
              {result.suggestions.map((suggestion) => (
                <li key={suggestion}>{suggestion}</li>
              ))}
            </ol>
          </section>
        ) : null}

        {user && history.length > 0 ? (
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-white">History</h2>
            {history.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-700 bg-panel p-4"
              >
                <p className="text-xs text-slate-400">
                  {item.filename || "Pasted resume"} ·{" "}
                  {new Date(item.created_at).toLocaleString()}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-300">
                  {item.roast}
                </p>
              </article>
            ))}
          </section>
        ) : null}
      </main>
    </div>
  );
}
