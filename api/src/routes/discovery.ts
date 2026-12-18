import { decode } from "he";
export const greenhouse = ["Groww", "Okta", "Rubrik", "Zscaler"];
const india =
  /\b(india|bengaluru|bangalore|mumbai|hyderabad|delhi|noida|gurugram|gurgaon|pune|chennai|kolkata|ahmedabad|kochi|jaipur|chandigarh|indore|coimbatore|kerala|karnataka|maharashtra|telangana|tamil nadu)\b/i;
export function region(s: string) {
  return s
    .toLowerCase()
    .replace(/bangalore/g, "bengaluru")
    .replace(/gurgaon/g, "gurugram");
}
export function inIndia(s: string) {
  return india.test(s);
}
export function level(title: string, description: string) {
  if (/\b(intern|internship|apprentice)\b/i.test(title)) return "Internship";
  if (
    /\b(senior|sr|staff|principal|lead|director|manager|head|architect|III|IV)\b/i.test(
      title,
    )
  )
    return "Senior";
  const years = description.match(
    /\b(\d{1,2})(?:\s*[-–to]+\s*\d+)?\+?\s*(?:years?|yrs?)\b.{0,30}\bexperience\b/i,
  );
  const min = years ? Number(years[1]) : null;
  if (min !== null && min >= 5) return "Senior";
  if (min !== null && min >= 2) return "Mid-level";
  if (
    /\b(fresher[s]?|new grad(?:uate)?|graduate trainee|trainee|entry[- ]level|campus hire)\b/i.test(
      title + " " + description,
    ) ||
    min === 0
  )
    return "Fresher";
  if (
    /\b(junior|jr|engineer[ -]+(I|1)|SDE[ -]?(I|1))\b/i.test(title) ||
    min === 1
  )
    return "Junior";
  return "Unspecified";
}
function plain(s: string) {
  return decode(
    decode(s)
      .replace(/<\s*(?:br|li|\/p|\/div)\b[^>]*>/gi, "\n")
      .replace(/<[^>]*>/g, " "),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n/g, "\n")
    .trim()
    .slice(0, 16000);
}
export async function extra(company: string) {
  const lever = company === "FamPay";
  const r = await fetch(
    lever
      ? "https://api.lever.co/v0/postings/fampay?mode=json"
      : "https://boards-api.greenhouse.io/v1/boards/" +
          company.toLowerCase() +
          "/jobs?content=true",
    { signal: AbortSignal.timeout(25000) },
  );
  if (!r.ok) throw Error();
  if (lever) {
    const jobs = (await r.json()) as Array<{
      id: string;
      text: string;
      categories: { location: string };
      descriptionPlain: string;
      lists: { content: string }[];
      applyUrl: string;
      createdAt: number;
      workplaceType: string;
    }>;
    return jobs
      .filter((j) => j.applyUrl?.startsWith("https://jobs.lever.co/"))
      .map((j) => ({
        company,
        key: "lever-" + j.id,
        title: j.text,
        location: j.categories.location || "",
        description:
          j.descriptionPlain +
          "\n" +
          j.lists.map((l) => plain(l.content)).join("\n"),
        url: j.applyUrl,
        date: new Date(j.createdAt).toISOString(),
        remote: j.workplaceType === "remote",
        salary: "",
      }));
  }
  const { jobs } = (await r.json()) as {
    jobs: Array<{
      id: number;
      title: string;
      location: { name: string };
      absolute_url: string;
      content: string;
      first_published: string;
      updated_at: string;
    }>;
  };
  return jobs
    .filter((j) => j.absolute_url?.startsWith("https://") && j.content)
    .map((j) => ({
      company,
      key: company + "-" + j.id,
      title: j.title.trim(),
      location: j.location.name || "",
      url: j.absolute_url,
      description: plain(j.content),
      date: j.first_published || j.updated_at,
      remote: /\bremote\b/i.test(j.location.name),
      salary: "",
    }));
}
