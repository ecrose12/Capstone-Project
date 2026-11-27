import { LAST_UPDATED, PRIVACY_SECTIONS } from "./privacy-content";
import "../about/about-page.css";

export const metadata = {
  title: "Privacy Policy · My Words Matter",
};

export default function PrivacyPage() {
  return (
    <main className="about-page">
      <h1>Privacy Policy</h1>
      {PRIVACY_SECTIONS.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs?.map((text) => (
            <p key={text}>{text}</p>
          ))}
          {section.list && (
            <ul>
              {section.list.map((text) => (
                <li key={text}>{text}</li>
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
