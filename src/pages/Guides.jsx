import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getHomeData } from "../data/homeData";
import { useSettings } from "../context/SettingsContext";
import "./Guides.css";

function normalize(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670\u0640\u0300-\u036f]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .toLocaleLowerCase();
}

function GuidePortrait({ guide }) {
  const [failed, setFailed] = useState(false);

  if (!guide.img || failed) {
    return (
      <div className="gd-portrait gd-initials" aria-hidden="true">
        {guide.name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((word) => word[0])
          .join(" ")}
      </div>
    );
  }

  return (
    <img
      className="gd-portrait"
      src={guide.img}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function GuideExperience({ guide, language, text }) {
  // Tariq's existing bio states 14 years. The other sample profiles provide no total.
  const years = guide.experienceYears ?? (guide.id === 1 ? 14 : null);

  return (
    <span>
      <strong>{text("سنوات الخبرة", "Years of experience")}</strong>{" "}
      {years == null
        ? text("غير محددة", "Not listed")
        : new Intl.NumberFormat(language).format(years)}
    </span>
  );
}

export default function Guides() {
  const { language, isArabic } = useSettings();
  const [query, setQuery] = useState("");
  const text = (ar, en) => (isArabic ? ar : en);
  const { guides } = getHomeData(language);
  const otherGuides = getHomeData(isArabic ? "en" : "ar").guides;
  const words = normalize(query.trim()).split(/\s+/).filter(Boolean);

  const visible = guides.filter((guide) => {
    const other = otherGuides.find((item) => item.id === guide.id);
    const versions = other ? [guide, other] : [guide];
    const content = normalize(
      versions
        .map((item) =>
          [item.name, item.role, item.langs, ...item.tags].join(" "),
        )
        .join(" "),
    );
    return words.every((word) => content.includes(word));
  });

  return (
    <main className="gd-page container">
      <header className="gd-intro">
        <h1>{text("عن مرشدينا", "About our guides")}</h1>
        <p>
          {text(
            "تعرّف على مرشدينا المحليين وتصفّح خبراتهم وتخصصاتهم في الأردن.",
            "Meet our local guides and explore their experience and specialties in Jordan.",
          )}
        </p>
        <p className="gd-booking-note">
          {text(
            "حجز مرشد خاص متاح قريبًا",
            "Private guide booking coming soon",
          )}
        </p>
      </header>

      <div className="gd-toolbar">
        <div className="gd-search">
          <label htmlFor="gd-query">
            {text("ابحث عن مرشد", "Find a guide")}
          </label>
          <input
            id="gd-query"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={text(
              "الاسم، التخصص أو اللغة",
              "Name, specialty or language",
            )}
          />
        </div>
        <p className="gd-count" role="status">
          {text("عدد النتائج", "Results")}{" "}
          {new Intl.NumberFormat(language).format(visible.length)}
        </p>
      </div>

      <div className="gd-list">
        {visible.map((guide) => (
          <article key={guide.id}>
            <Link className="gd-guide gd-card-link" to={"/guides/" + guide.id}>
              <GuidePortrait guide={guide} />
              <div className="gd-bio">
                <h2>{guide.name}</h2>
                <p className="gd-role">{guide.role}</p>
                <p className="gd-experience">
                  <GuideExperience
                    guide={guide}
                    language={language}
                    text={text}
                  />
                </p>
                <p className="gd-description gd-summary">
                  {guide.bio || guide.quote}
                </p>
                <span className="gd-profile-label">
                  {text("عرض الملف الشخصي", "View profile")}
                </span>
              </div>
            </Link>
          </article>
        ))}
      </div>

      {visible.length === 0 && (
        <div className="gd-empty">
          <p>
            {text(
              "ما لقينا مرشد بهالبحث. جرّب اسم أو لغة ثانية.",
              "No guides match your search. Try another name or language.",
            )}
          </p>
          <button type="button" onClick={() => setQuery("")}>
            {text("عرض كل المرشدين", "Show all guides")}
          </button>
        </div>
      )}
    </main>
  );
}

export function GuideDetails() {
  const { guideId } = useParams();
  const { language, isArabic } = useSettings();
  const text = (ar, en) => (isArabic ? ar : en);
  const guide = getHomeData(language).guides.find(
    (item) => String(item.id) === guideId,
  );

  return (
    <main className="gd-page container">
      <Link className="gd-back" to="/guides">
        {text("العودة إلى المرشدين", "Back to guides")}
      </Link>

      {guide ? (
        <article className="gd-guide gd-details">
          <GuidePortrait key={guide.id} guide={guide} />
          <div className="gd-bio">
            <h1>{guide.name}</h1>
            <p className="gd-role">{guide.role}</p>
            <p className="gd-experience">
              <GuideExperience guide={guide} language={language} text={text} />
            </p>
            <section className="gd-about">
              <h2>{text("نبذة عن المرشد", "Biography")}</h2>
              <p className="gd-description">{guide.bio || guide.quote}</p>
            </section>
            <p className="gd-languages">
              <strong>{text("اللغات", "Languages")}</strong> {guide.langs}
            </p>
            <ul
              className="gd-specialties"
              aria-label={text("التخصصات", "Specialties")}
            >
              {guide.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            <p className="gd-rating">
              <span aria-hidden="true">★ </span>
              <span>
                {text("التقييم", "Rating")} <bdi>{guide.rating}/5</bdi>
              </span>
              <span className="gd-review-count">{guide.reviews}</span>
            </p>
          </div>
        </article>
      ) : (
        <h1>{text("المرشد غير موجود", "Guide not found")}</h1>
      )}
    </main>
  );
}
