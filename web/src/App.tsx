import Career from "./Career";
import { useEffect, useState, type FormEvent } from "react";
import * as api from "./api";

function AuthPanel({ onDone }: { onDone: (email: string) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const fn = mode === "login" ? api.login : api.register;
      const { user } = await fn(email, password);
      onDone(user.email);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth">
      <h1>See which jobs fit your resume</h1>
      <p className="lede">
        Upload a PDF. You get a ranked list of roles, and the skills each one
        asks for that your resume doesn't list yet.
      </p>
      <form onSubmit={submit}>
        <label>
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            required
            minLength={8}
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="btn" disabled={busy}>
          {mode === "login" ? "Sign in" : "Create account"}
        </button>
      </form>
      <button
        type="button"
        className="link"
        onClick={() => setMode(mode === "login" ? "register" : "login")}
      >
        {mode === "login"
          ? "Need an account? Create one"
          : "Have an account? Sign in"}
      </button>
    </section>
  );
}

function AtsPanel({ file }: { file: File | null }) {
  const [jd, setJd] = useState("");
  const [report, setReport] = useState<api.AtsReport | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      setReport(await api.atsCheck(file, jd));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>ATS readiness</h2>
      <p className="hint">
        Checks whether software that screens resumes can read yours. Paste a job
        description to check its keywords too.
      </p>
      <textarea
        rows={5}
        aria-label="Job description"
        placeholder="Optional: paste a job description"
        value={jd}
        onChange={(e) => setJd(e.target.value)}
      />
      <button className="btn secondary" onClick={run} disabled={!file || busy}>
        {busy ? "Checking…" : "Check this resume"}
      </button>
      {!file && (
        <p className="hint">
          Choose your PDF above first. The browser doesn't keep the file after a
          reload.
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {report && (
        <div className="report">
          <p>
            <strong>{report.score} out of 100.</strong> {report.note}
          </p>
          <dl className="parts">
            {Object.entries(report.breakdown).map(([name, p]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>
                  <span className="bar small">
                    <span
                      style={{ width: `${(p.earned / p.possible) * 100}%` }}
                    />
                  </span>
                  {p.earned} of {p.possible}
                </dd>
              </div>
            ))}
          </dl>
          {report.issues.length > 0 && (
            <>
              <h3>What to fix</h3>
              <ul>
                {report.issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  );
}

export default function App() {
  const [email, setEmail] = useState<string | null>(null);
  const [checking, setChecking] = useState(api.hasToken());
  const [resume, setResume] = useState<api.ResumeInfo | null>(null);
  const [matches, setMatches] = useState<api.MatchRow[] | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const latest = await api.latestResume().catch(() => null);
    setResume(latest);
    setMatches(null);
  }

  useEffect(() => {
    if (!api.hasToken()) return;
    api
      .me()
      .then((u) => {
        setEmail(u.email);
        return refresh();
      })
      .catch(() => api.setToken(null))
      .finally(() => setChecking(false));
  }, []);

  async function onUpload(selected: File) {
    setBusy(true);
    setError("");
    setFile(selected);
    try {
      await api.uploadResume(selected);
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    api.setToken(null);
    setEmail(null);
    setResume(null);
    setMatches(null);
    setFile(null);
  }

  async function afterAuth(userEmail: string) {
    setEmail(userEmail);
    try {
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className={email && !checking ? "" : "shell"}>
      {(!email || checking) && (
        <header>
          <span className="brand">Career Intel</span>
          {email && (
            <span className="who">
              {email}
              <button type="button" className="link" onClick={signOut}>
                Sign out
              </button>
            </span>
          )}
        </header>
      )}

      {checking ? (
        <p className="hint">Loading…</p>
      ) : !email ? (
        <AuthPanel onDone={afterAuth} />
      ) : (
        <Career resumeId={resume?.id} email={email} signOut={signOut}>
          <div className="shell">
            <main>
              <section>
                <h2>Your resume</h2>
                {resume ? (
                  <p>
                    Saved {resume.filename}. We found {resume.skills.length}{" "}
                    skills in it.
                  </p>
                ) : (
                  <p className="hint">
                    No resume yet. Upload a PDF with selectable text, not a
                    scan.
                  </p>
                )}
                <label className={`btn${busy ? " disabled" : ""}`}>
                  {busy ? "Working…" : resume ? "Replace PDF" : "Upload PDF"}
                  <input
                    className="sr-only"
                    type="file"
                    accept="application/pdf"
                    disabled={busy}
                    onChange={(e) => {
                      const selected = e.target.files?.[0];
                      if (selected) onUpload(selected);
                      e.target.value = "";
                    }}
                  />
                </label>
                {error && (
                  <p className="error" role="alert">
                    {error}
                  </p>
                )}
                {resume && (
                  <div className="skills">
                    {resume.skills.map((s) => (
                      <span className="chip have" key={s}>
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </section>

              {resume && !matches && (
                <button
                  className="btn"
                  onClick={() =>
                    api
                      .match(10)
                      .then(setMatches)
                      .catch((e) => setError(e.message))
                  }
                >
                  Compare sample jobs
                </button>
              )}
              {matches && (
                <section>
                  <h2>Best matches</h2>
                  <p className="hint">
                    Solid tags are on your resume. Dashed tags are asked for but
                    missing. Fit is relative to the other jobs in this list.
                  </p>
                  <ol className="matches">
                    {matches.map((m, i) => (
                      <li key={m.jobId}>
                        <div className="match-head">
                          <span className="rank">{i + 1}</span>
                          <h3>{m.title}</h3>
                        </div>
                        <div
                          className="bar"
                          role="img"
                          aria-label={`Relative fit ${Math.round(m.fitScore * 100)} out of 100`}
                        >
                          <span style={{ width: `${m.fitScore * 100}%` }} />
                        </div>
                        <div className="skills">
                          {m.matchedSkills.map((s) => (
                            <span className="chip have" key={s}>
                              {s}
                            </span>
                          ))}
                          {m.missingSkills.map((s) => (
                            <span className="chip lack" key={s}>
                              {s}
                            </span>
                          ))}
                          {m.matchedSkills.length + m.missingSkills.length ===
                            0 && (
                            <span className="hint">
                              No skills we track were named in this job.
                            </span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              <AtsPanel file={file} />
            </main>
          </div>
        </Career>
      )}
    </div>
  );
}
