import type { Metadata } from "next";
import { getMechanisms } from "@/lib/store";
import { canPersistSubmissions } from "@/lib/persist";
import SubmitForm from "@/components/SubmitForm";

export const metadata: Metadata = { title: "Submit a story" };
export const dynamic = "force-dynamic";

export default async function Submit() {
  const open = canPersistSubmissions();
  const mechs = open ? await getMechanisms() : [];
  return (
    <div className="measure">
      <header className="pagehead">
        <h1>Submit a story</h1>
        {open
          ? <p className="kv">Know a story that worked for a brand? Send it in. Every story needs a working source link, and a person reviews it before it appears. Please write the summary in your own words.</p>
          : <p className="kv">The archive is live, and submissions will open once a database is connected so your story is not lost.</p>}
      </header>
      {open
        ? <SubmitForm mechs={mechs} />
        : (
          <div className="notice">
            <p style={{ margin: 0 }}><strong>Submissions open soon.</strong> This live version cannot save new stories yet, because there is no database behind it. Browse the library in the meantime, or come back shortly.</p>
          </div>
        )}
    </div>
  );
}
