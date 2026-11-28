import Link from "next/link";
import { LAST_UPDATED, PRIVACY_LINKS, PRIVACY_SECTIONS } from "./privacy-content";
import "../about/about-page.css";

export const metadata = {
  title: "Privacy Policy · My Words Matter",
};

// Turns phrases like "Contact Support page" into links.
function withLinks(text) {
  const phrases = Object.keys(PRIVACY_LINKS);
  const parts = text.split(new RegExp(`(${phrases.join("|")})`));
  return parts.map((part, i) =>
    PRIVACY_LINKS[part] ? (
      <Link key={i} href={PRIVACY_LINKS[part]}>
        {part}
      </Link>
    ) : (
      part
    )
  );
}

export default function PrivacyPage() {
  return (
    <main className="about-page">
      <h1>Privacy Policy</h1>
      {PRIVACY_SECTIONS.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs?.map((text) => (
            <p key={text}>{withLinks(text)}</p>
          ))}
          {section.list && (
            <ul>
              {section.list.map((text) => (
                <li key={text}>{withLinks(text)}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <p>
        <em>Last updated: {LAST_UPDATED}</em>
      </p>
    </main>
  );
}
