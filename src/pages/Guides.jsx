import { useState } from "react";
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
        {guide.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join(" ")}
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

export default function Guides() {
  const { language, isArabic, currency, formatMoney, ratesLoading, ratesError } = useSettings();
  const [query, setQuery] = useState("");
  const text = (ar, en) => (isArabic ? ar : en);
  const { guides } = getHomeData(language);
  const englishGuides = getHomeData("en").guides;
  const arabicGuides = getHomeData("ar").guides;
  const words = normalize(query.trim()).split(/\s+/).filter(Boolean);

  const visible = guides.filter((guide) => {
    const versions = [
      guide,
      englishGuides.find((item) => item.id === guide.id),
      arabicGuides.find((item) => item.id === guide.id),
    ].filter(Boolean);
    const content = normalize(versions.map((item) =>
      [item.name, item.role, item.langs, ...item.tags].join(" ")
    ).join(" "));
    return words.every((word) => content.includes(word));
  });

  const usd = new Intl.NumberFormat(isArabic ? "ar-JO" : "en-US", {
    style: "currency",
    currency: "USD",
    currencyDisplay: "code",
  });

  return (
    <main className="gd-page container">
      <header className="gd-intro">
        <h1>{text("تعرّف على مرشدينا", "Meet your local guides")}</h1>
        <p>
          {text(
            "تاريخ، طبيعة أو مغامرة؟ اعثر على مرشد يشاركك اهتماماتك ويعرّفك على الأردن بطريقته.",
            "History, nature or adventure? Find a guide who shares your interests and brings Jordan to life."
          )}
        </p>
      </header>

      <div className="gd-toolbar">
        <div className="gd-search">
          <label htmlFor="gd-query">{text("ابحث عن مرشد", "Find a guide")}</label>
          <input
            id="gd-query"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={text("الاسم، التخصص أو اللغة", "Name, specialty or language")}
          />
        </div>
        <p className="gd-count" role="status">
          {text("عدد النتائج", "Results")}{" "}
          {new Intl.NumberFormat(language).format(visible.length)}
        </p>
      </div>

      {currency !== "USD" && (
        <div className="gd-currency-note">
          <p role="status">
            {ratesLoading
              ? text("جارٍ تحديث الأسعار. الأسعار برمز USD بالدولار.", "Updating prices. Amounts marked USD are in US dollars.")
              : ratesError
                ? text("تعذّر تحديث سعر الصرف. تحقّق من العملة بجانب السعر.", "Exchange rates could not be updated. Check the currency beside each price.")
                : text("الأسعار المحوّلة تقديرية.", "Converted prices are estimates.")}
          </p>
          <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">
            {text("أسعار الصرف من ExchangeRate-API", "Rates by ExchangeRate-API")}
          </a>
        </div>
      )}

      <div className="gd-list">
        {visible.map((guide) => (
          <article className="gd-guide" key={guide.id}>
            <GuidePortrait guide={guide} />
            <div className="gd-bio">
              <h2>{guide.name}</h2>
              <p className="gd-role">{guide.role}</p>
              <p className="gd-rating">
                <span aria-hidden="true">★ </span>
                <span>{text("التقييم", "Rating")} <bdi>{guide.rating}/5</bdi></span>
                <span className="gd-review-count">{guide.reviews}</span>
              </p>
              <p className="gd-description">{guide.quote}</p>
              <ul className="gd-specialties" aria-label={text("التخصصات", "Specialties")}>
                {guide.tags.map((tag) => <li key={tag}>{tag}</li>)}
              </ul>
              <p className="gd-languages">
                <strong>{text("يتحدث", "Languages")}</strong>{" "}{guide.langs}
              </p>
            </div>
            <div className="gd-rate">
              <span>{text("السعر اليومي", "Daily rate")}</span>
              <strong><bdi>{formatMoney(guide.rate) ?? usd.format(guide.rate)}</bdi></strong>
            </div>
          </article>
        ))}
      </div>

      {visible.length === 0 && (
        <div className="gd-empty">
          <p>{text("ما لقينا مرشد بهالبحث. جرّب اسم أو لغة ثانية.", "No guides match your search. Try another name or language.")}</p>
          <button type="button" onClick={() => setQuery("")}>
            {text("عرض كل المرشدين", "Show all guides")}
          </button>
        </div>
      )}
    </main>
  );
}
