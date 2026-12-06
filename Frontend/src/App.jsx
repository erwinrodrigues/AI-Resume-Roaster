import { useState } from "react";
import api from "./api";

const MIN_LENGTH = 200;

export default function App() {
  const [resumeText, setResumeText] = useState("");
  const [loading, setLoading] = useState(false);
  const [roast, setRoast] = useState("");
  const [error, setError] = useState("");

  const length = resumeText.trim().length;
  const tooShort = length < MIN_LENGTH;

  async function handleSubmit(event) {
    event.preventDefault();
    if (tooShort || loading) return;

    setLoading(true);
    setError("");
    setRoast("");

    try {
      const { data } = await api.post("/api/roast", {
        resumeText: resumeText.trim(),
      });
      setRoast(data.roast ?? "");
    } catch (err) {
      setError(err.response?.data?.error || "Failed to generate a roast.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-svh bg-night font-sans text-slate-100">
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-5 py-16">
        <header className="flex flex-col gap-3">
          <p className="text-sm font-semibold tracking-wide text-accent uppercase">
            Resume review, with teeth
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            AI Resume Roaster
          </h1>
          <p className="text-lg text-slate-300">
            A short roast, then three fixes you can actually use.
          </p>
          <p className="max-w-xl text-slate-400">
            Paste your resume. We read it, tease the fluff, and leave you with
            concrete ways to make the next version stronger.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-3xl border border-slate-700 bg-panel p-5 shadow-sm sm:p-7"
        >
          <label htmlFor="resume" className="text-sm font-medium text-slate-300">
            Your resume
          </label>
          <textarea
            id="resume"
            value={resumeText}
            onChange={(event) => setResumeText(event.target.value)}
            placeholder="Paste the full text of your resume..."
            rows={12}
            className="min-h-64 w-full resize-y rounded-2xl border border-slate-600 bg-field px-4 py-3 text-base leading-relaxed text-slate-100 outline-none transition placeholder:text-slate-400 focus:border-accent"
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className={tooShort ? "text-sm text-slate-400" : "text-sm text-accent"}>
              {length} / {MIN_LENGTH} characters
              {tooShort ? " minimum" : ""}
            </p>
            <button
              type="submit"
              disabled={tooShort || loading}
              className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
            >
              {loading ? "Roasting..." : "Roast My Resume"}
            </button>
          </div>
          {error ? <p className="text-sm text-red-400">{error}</p> : null}
        </form>

        {roast ? (
          <section className="animate-fade-in rounded-3xl border border-slate-700 bg-panel p-5 shadow-sm sm:p-7">
            <h2 className="text-lg font-semibold text-white">Your roast</h2>
            <p className="mt-3 whitespace-pre-wrap leading-relaxed text-slate-300">
              {roast}
            </p>
          </section>
        ) : null}
      </main>
    </div>
  );
}
