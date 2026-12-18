import { useState, useEffect } from "react";
import {
  Moon,
  Sun,
  Orbit,
  Search,
  Bookmark,
  ArrowUpRight,
  ChartNoAxesColumnIncreasing,
  Layers,
  FileText,
  MapPin,
  Trash2,
  Check,
  Plus,
} from "lucide-react";
import { request } from "./api";
import "./career.css";

const tabs = ["Discover", "Skill lab", "Applications", "Resume & ATS"];
const stages = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
const icons = [Search, ChartNoAxesColumnIncreasing, Layers, FileText];
type Entry = {
  key: string;
  title: string;
  company: string;
  url: string;
  location: string;
  stage: string;
};
type Job = Entry & {
  level: string;
  matched: string[];
  missing: string[];
  description: string;
  salary: string;
  remote: boolean;
  date: string;
};
type Results = { jobs: Job[]; total: number; offline: string[] };
function age(date: string) {
  const days = Math.floor((Date.now() - Date.parse(date)) / 86400000);
  return !Number.isFinite(days) || days < 0
    ? new Date(date).toLocaleDateString()
    : days === 0
      ? "Today"
      : days === 1
        ? "Yesterday"
        : days + " days ago";
}
export default function Career({
  email,
  signOut,
  resumeId,
  children,
}: {
  email: string;
  signOut: () => void;
  resumeId?: string;
  children: React.ReactNode;
}) {
  const [dark, setDark] = useState(
    () => localStorage.getItem("career-theme") === "dark",
  );
  useEffect(() => {
    document.documentElement.classList.toggle("night", dark);
    localStorage.setItem("career-theme", dark ? "dark" : "light");
    return () => document.documentElement.classList.remove("night");
  }, [dark]);
  const [page, go] = useState(resumeId ? 0 : 3);
  return (
    <>
      <div className="career">
        <nav>
          <strong>
            <Orbit size={30} />
            Career Intel
          </strong>
          {icons.map((Icon, i) => (
            <button key={i} aria-pressed={page === i} onClick={() => go(i)}>
              <Icon />
              {tabs[i]}
            </button>
          ))}
          <button
            className="theme"
            aria-label="Toggle dark mode"
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button title={email} onClick={signOut}>
            Sign out
          </button>
        </nav>
        <Workspace key={resumeId} hasResume={!!resumeId} page={page} go={go} />
      </div>
      <div hidden={page !== 3}>{children}</div>
    </>
  );
}
function Workspace({
  hasResume,
  page,
  go,
}: {
  hasResume: boolean;
  page: number;
  go: (n: number) => void;
}) {
  const [results, setResults] = useState<Results>();
  const [busy, setBusy] = useState(false);
  const [saving, save] = useState(false);
  const [error, fail] = useState("");
  const [selected, pick] = useState<string[]>([]);
  const [entries, update] = useState<Entry[]>([]);
  const [stage, filter] = useState("");
  const [label, setLabel] = useState("");
  function api<T>(path: string, method = "GET", body?: object) {
    return request<T>("/api/opportunities/" + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  async function track(key?: string, next?: string) {
    save(true);
    fail("");
    try {
      if (key)
        await api("applications", next ? "PUT" : "DELETE", {
          key,
          stage: next,
        });
      update(await api<Entry[]>("applications"));
    } catch (e) {
      fail(String(e));
    } finally {
      save(false);
    }
  }
  const [batch, setBatch] = useState(1);
  const [last, remember] = useState<FormData>();
  async function search(form: FormData, n = 1) {
    remember(form);
    setBatch(n);
    const india = form.has("india"),
      level = String(form.get("level") || "");
    const q = String(form.get("q") || ""),
      where = String(form.get("where") || ""),
      remote = form.has("remote");
    setBusy(true);
    fail("");
    setResults(undefined);
    pick([]);
    try {
      setResults(
        await api<Results>(
          "jobs?" +
            new URLSearchParams({
              q,
              where,
              remote: String(remote),
              india: String(india),
              level,
              page: String(n),
            }),
        ),
      );
      setLabel(
        [
          q || "All roles",
          india ? "India" : "Worldwide",
          level,
          where,
          remote ? "Remote" : "",
        ]
          .filter(Boolean)
          .join(" · "),
      );
    } catch (e) {
      fail(String(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    const timer = setTimeout(() => {
      if (hasResume) {
        const form = document.querySelector<HTMLFormElement>(".career form");
        if (form) void search(new FormData(form));
      }
      void track();
    }, 0);
    return () => clearTimeout(timer);
    // Refresh after a resume upload, retaining the last submitted search within the workspace.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasResume]);
  const jobs = results?.jobs || [];
  const demand = new Map<string, number>();
  for (const j of jobs)
    for (const skill of j.missing)
      demand.set(skill, (demand.get(skill) || 0) + 1);
  const skills = [...demand].sort((a, b) => b[1] - a[1]);
  const eligible = (added: string[]) =>
    jobs.filter((j) => {
      const total = j.matched.length + j.missing.length;
      return (
        total > 0 &&
        (j.matched.length + j.missing.filter((s) => added.includes(s)).length) /
          total >=
          0.7
      );
    });
  const before = eligible([]),
    after = eligible(selected);
  const apply = (j: Entry) => (
    <a href={j.url} target="_blank" rel="noreferrer">
      Apply <ArrowUpRight />
    </a>
  );
  return (
    <main hidden={page === 3}>
      <header>
        <div>
          <small>CAREER INTEL　 /　 {tabs[page]?.toUpperCase()}</small>
          <h1>
            {
              [
                "Find your next role",
                "Explore your skill gaps",
                "Your applications",
              ][page]
            }
          </h1>
          <p>
            {
              [
                "Explore nine employer boards with your latest resume.",
                "Try new skills against your latest search. Your resume stays unchanged.",
                "Keep track of each role from first bookmark to final decision.",
              ][page]
            }
          </p>
        </div>
        <div className="orbits" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      </header>
      {!hasResume && page === 0 && (
        <article>
          <button onClick={() => go(3)}>Upload a resume to rank jobs</button>
        </article>
      )}
      <form
        hidden={page !== 0 || !hasResume}
        onSubmit={(e) => {
          e.preventDefault();
          void search(new FormData(e.currentTarget));
        }}
      >
        <label>
          <Search />
          <input
            name="q"
            aria-label="Role or company"
            placeholder="Role or company"
            defaultValue=""
          />
        </label>
        <label>
          <MapPin />
          <input
            name="where"
            aria-label="Location"
            placeholder="City or country"
          />
        </label>
        <select aria-label="Experience" name="level">
          <option value="">All experience</option>
          {[
            "Early career",
            "Internship",
            "Fresher",
            "Junior",
            "Mid-level",
            "Senior",
          ].map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <label className="toggle">
          <input type="checkbox" name="india" defaultChecked />
          India only
        </label>
        <label>
          <input type="checkbox" name="remote" />
          Remote only
        </label>
        <button className="primary" disabled={busy}>
          Search jobs
        </button>
      </form>
      {page === 0 && hasResume && (
        <details className="guide">
          <summary>How experience and coverage are estimated</summary>Experience
          is inferred from job titles and years requested. Early career includes
          internships, fresher and junior roles. Check the listing for
          eligibility. Coverage counts recognized skill mentions, including
          optional skills. Ranking also considers meaning.
        </details>
      )}
      {error && <p role="alert">{error}</p>}
      {page < 2 && busy && (
        <article role="status">
          Finding openings and comparing your skills…
        </article>
      )}
      {page < 2 && results && (
        <>
          <p>
            <strong>{label}</strong> {results.total} openings · {jobs.length}{" "}
            ranked on this page
            {results.total > 40 && last && (
              <span className="pager">
                <button
                  disabled={batch === 1}
                  onClick={() => search(last, batch - 1)}
                >
                  Previous
                </button>{" "}
                {batch} / {Math.ceil(results.total / 40)}{" "}
                <button
                  disabled={batch * 40 >= results.total}
                  onClick={() => search(last, batch + 1)}
                >
                  Next
                </button>
              </span>
            )}
          </p>
          {!!results.offline.length && (
            <p>Temporarily unavailable: {results.offline.join(", ")}</p>
          )}
          {!jobs.length && (
            <article>
              No openings matched. Try Early career for internships, fresher and
              junior roles, or clear India only for worldwide results.
            </article>
          )}
        </>
      )}
      {page === 0 && jobs.length > 0 && (
        <div className="layout">
          <section>
            {jobs.map((j) => {
              const saved = entries.find((e) => e.key === j.key);
              const count = j.matched.length + j.missing.length;
              const pct = count
                ? Math.round((100 * j.matched.length) / count)
                : 0;
              return (
                <article key={j.key}>
                  <div className="row">
                    <img
                      className="brandmark"
                      alt=""
                      src={
                        "/brands/" +
                        j.company.toLowerCase() +
                        (j.company === "Linear" ? ".jpg" : ".png")
                      }
                    />
                    <div className="grow">
                      <small>
                        {j.company} · {age(j.date)}
                      </small>
                      <h2>{j.title}</h2>
                    </div>
                    <button
                      data-stage={saved?.stage}
                      disabled={saving || !!saved}
                      onClick={() => track(j.key, "Saved")}
                    >
                      <Bookmark fill={saved ? "currentColor" : "none"} />
                      {saved?.stage || "Save"}
                    </button>
                  </div>
                  <p>
                    {j.location} · {j.level}
                    {j.remote ? " · Remote" : ""} {j.salary}
                  </p>
                  <div className="chips">
                    {j.matched.map((s) => (
                      <span key={s}>✓ {s}</span>
                    ))}
                    {j.missing.map((s) => (
                      <span className="missing" key={s}>
                        + {s}
                      </span>
                    ))}
                  </div>
                  <details>
                    <summary>Job description</summary>
                    {j.description}
                  </details>
                  <footer>
                    {count > 0 && (
                      <div
                        className="gauge"
                        style={{
                          background:
                            "conic-gradient(#14b895 " + pct + "%, #dce4eb 0)",
                        }}
                      >
                        <b>{pct}%</b>
                      </div>
                    )}
                    <div className="grow">
                      {count
                        ? j.matched.length + " of " + count + " skills matched"
                        : "No skills detected"}
                      {count === 1 && <small> · Limited evidence</small>}
                    </div>
                    {apply(j)}
                  </footer>
                </article>
              );
            })}
          </section>
          <aside>
            <article>
              <small>SKILL LAB</small>
              <h2>Top missing skills</h2>
              <p>Mentions on this page</p>
              {skills.slice(0, 5).map(([s, n]) => (
                <div key={s}>
                  <footer>
                    {s}
                    <b>{n}</b>
                  </footer>
                  <progress max={jobs.length} value={n} />
                </div>
              ))}
              {!skills.length && <p>No gaps detected.</p>}
              <button className="primary" onClick={() => go(1)}>
                Simulate skills <ArrowUpRight />
              </button>
            </article>
          </aside>
        </div>
      )}
      {page === 1 &&
        !busy &&
        (!jobs.length ? (
          <button onClick={() => go(0)}>Search jobs first</button>
        ) : (
          <div className="layout">
            <article>
              <h2>Skills to try</h2>
              <p>Counts show how many postings mention each missing skill.</p>
              <div className="chips">
                {skills.map(([s, n]) => {
                  const on = selected.includes(s);
                  return (
                    <button
                      key={s}
                      aria-pressed={on}
                      onClick={() =>
                        pick(
                          on
                            ? selected.filter((t) => t !== s)
                            : [...selected, s],
                        )
                      }
                    >
                      {on ? <Check /> : <Plus />}
                      {s} · {n}
                    </button>
                  );
                })}
              </div>
              {!skills.length && "No missing skills detected."}
              <hr />
              <button onClick={() => pick([])}>Reset selection</button>
            </article>
            <aside>
              <article>
                <small>ROLES AT 70% SKILL COVERAGE</small>
                <h1>
                  {before.length} → {after.length}
                </h1>
                <progress value={after.length} max={jobs.length} />
                <p>
                  Based on detected skills on this page only. Roles without
                  detected skills are excluded. This is an estimate, not a
                  hiring prediction.
                </p>
                {after
                  .filter((j) => !before.includes(j))
                  .map((j) => (
                    <p key={j.key}>
                      {j.company} · {j.title} {apply(j)}
                    </p>
                  ))}
              </article>
            </aside>
          </div>
        ))}
      {page === 2 && (
        <>
          <div className="chips">
            {["", ...stages].map((s) => (
              <button
                key={s}
                aria-pressed={stage === s}
                onClick={() => filter(s)}
              >
                {s || "All"} ·{" "}
                {entries.filter((e) => !s || e.stage === s).length}
              </button>
            ))}
            <button onClick={() => track()}>Refresh</button>
          </div>
          <p>Update stages manually after applying.</p>
          {!entries.some((e) => !stage || e.stage === stage) && (
            <article>
              No applications here yet.{" "}
              <button onClick={() => go(0)}>Discover jobs</button>
            </article>
          )}
          {entries
            .filter((e) => !stage || e.stage === stage)
            .map((e) => (
              <article key={e.key} className="row">
                <div className="grow">
                  <h2>{e.title}</h2>
                  {e.company} · {e.location}
                </div>
                {apply(e)}
                <select
                  aria-label={"Stage for " + e.title}
                  disabled={saving}
                  data-stage={e.stage}
                  value={e.stage}
                  onChange={(ev) => track(e.key, ev.target.value)}
                >
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button
                  aria-label="Remove"
                  disabled={saving}
                  onClick={() =>
                    confirm("Remove this application?") && track(e.key)
                  }
                >
                  <Trash2 />
                </button>
              </article>
            ))}
        </>
      )}
    </main>
  );
}
