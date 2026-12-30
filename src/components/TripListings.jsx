import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import { categoryLabelsAr } from "../data/homeData";
import { getTripCategories, getTrips, getTripImage, localizeTrip } from "../services/trips";
import { showSindibadAlert } from "../utils/sindibadAlert";
import "../pages/Home.css";
import "../pages/DestinationDetails.css";

const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join("");

export default function TripListings({
  standalone = false,
  showCategories = false,
}) {
  const { language, isArabic, formatMoney } = useSettings();
  const Heading = standalone ? "h1" : "h2";

  const [cat, setCat] = useState(null);
  const [trips, setTrips] = useState([]);
  const [categories, setCategories] = useState(null);
  const [categoriesFailed, setCategoriesFailed] = useState(false);
  const [categoryAttempt, setCategoryAttempt] = useState(0);

  useEffect(() => {
    if (!showCategories) return;
    const controller = new AbortController();

    getTripCategories({ signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setCategories(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCategoriesFailed(true);
          void showSindibadAlert({
            icon: "error",
            title: isArabic ? "تعذّر تحميل التصنيفات" : "Could not load categories",
            text: isArabic ? "جرّب إعادة المحاولة." : "Please try again.",
            isArabic,
          });
        }
      });

    return () => controller.abort();
  }, [showCategories, categoryAttempt, isArabic]);
  const [tripsStatus, setTripsStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const requestedCategory = showCategories ? cat : null;

  useEffect(() => {
    const controller = new AbortController();

    getTrips({ categoryId: requestedCategory, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setTrips(data);
        setTripsStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setTripsStatus("error");
          void showSindibadAlert({
            icon: "error",
            title: isArabic ? "تعذّر تحميل الرحلات" : "Could not load trips",
            text: isArabic ? "تأكد أن الباك شغّال وجرّب مرة أخرى." : "Check that the backend is running and try again.",
            isArabic,
          });
        }
      });

    return () => controller.abort();
  }, [attempt, requestedCategory, isArabic]);

  const tripCategories = new Map();
  for (const row of showCategories ? (categories ?? []) : trips) {
    if (row.categoryId != null && row.categoryName) {
      tripCategories.set(row.categoryId, row.categoryName);
    }
  }

  const shown =
    showCategories || cat === null
      ? trips
      : trips.filter((trip) => trip.categoryId === cat);

  function chooseCategory(id) {
    if (cat === id) return;
    if (showCategories) setTripsStatus("loading");
    setCat(id);
  }

  const dateFormatter = new Intl.DateTimeFormat(isArabic ? "ar-JO" : "en-US", {
    day: "numeric",
    month: "short",
  });

  function formatTripDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
  }

  function displayPrice(value) {
    if (value == null || value === "") return "";
    return formatMoney(value) ?? `${value} USD`;
  }

  const text = (ar, en) => (isArabic ? ar : en);

  return (
    <section className="section container">
      <div className="sec-head">
        <div>
          <span className="eyebrow">
            {text("رحلات بمجموعات صغيرة", "Curated small groups")}
          </span>

          <Heading>
            {showCategories
              ? text("تصنيفات الرحلات", "Trip categories")
              : standalone
                ? text("الرحلات", "Trips")
                : text("اختر مغامرتك القادمة", "Handcrafted Expeditions")}
          </Heading>

          <p>
            {text(
              "استكشف الرحلات القادمة واختر التجربة اللي بتناسبك.",
              "Explore upcoming trips and find the experience that suits you.",
            )}
          </p>
        </div>

        {(showCategories
          ? tripCategories.size > 0
          : tripsStatus === "ready" && trips.length > 0) && (
          <div className="chips">
            <button
              type="button"
              className={cat === null ? "chip on" : "chip"}
              aria-pressed={cat === null}
              onClick={() => chooseCategory(null)}
            >
              {text("كل الرحلات", "All Trips")}
            </button>
            {Array.from(tripCategories, ([id, name]) => (
              <button
                type="button"
                key={id}
                className={cat === id ? "chip on" : "chip"}
                aria-pressed={cat === id}
                onClick={() => chooseCategory(id)}
              >
                {isArabic ? categoryLabelsAr[name] || name : name}
              </button>
            ))}
          </div>
        )}
      </div>

      {showCategories &&
        categories === null &&
        (categoriesFailed ? (
          <div>
            <p role="alert">
              {text("تعذّر تحميل التصنيفات.", "Couldn't load categories.")}
            </p>
            <button
              type="button"
              className="btn btn-blue"
              onClick={() => {
                setCategoriesFailed(false);
                setCategoryAttempt((current) => current + 1);
              }}
            >
              {text("إعادة المحاولة", "Try again")}
            </button>
          </div>
        ) : (
          <p role="status">
            {text("جارٍ تحميل التصنيفات…", "Loading categories…")}
          </p>
        ))}
      {showCategories && categories?.length === 0 && (
        <p role="status">
          {text(
            "ما في تصنيفات رحلات حاليًا.",
            "No trip categories are available.",
          )}
        </p>
      )}

      {tripsStatus === "loading" && (
        <p role="status">{text("جارٍ تحميل الرحلات…", "Loading trips…")}</p>
      )}

      {tripsStatus === "error" && (
        <div>
          <p role="alert">
            {text(
              "ما قدرنا نحمّل الرحلات. جرّب مرة ثانية.",
              "We couldn't load the trips. Please try again.",
            )}
          </p>
          <button
            type="button"
            className="btn btn-blue"
            onClick={() => {
              setTripsStatus("loading");
              setAttempt((current) => current + 1);
            }}
          >
            {text("إعادة المحاولة", "Try again")}
          </button>
        </div>
      )}

      {tripsStatus === "ready" && (
        <div className="cards3">
          {shown
            .map((trip) => localizeTrip(trip, language))
            .map((trip) => (
              <Link className="card dd-expedition" key={trip.tripId} to={`/tours/${trip.tripId}`}>
                <div className="trip-img" style={{ backgroundImage: `url("${getTripImage(trip)}")` }}>
                  {trip.startDate && (
                    <span className="date">
                      {formatTripDate(trip.startDate)}
                      {trip.endDate && <> – {formatTripDate(trip.endDate)}</>}
                    </span>
                  )}
                  {trip.maxParticipants != null && (
                    <span className="seats">
                      {text("حتى", "Up to")} {trip.maxParticipants} {text("مسافرين", "guests")}
                    </span>
                  )}
                  {trip.pricePerPerson != null && (
                    <span className="price-tag">
                      <bdi>{displayPrice(trip.pricePerPerson)}</bdi> / {text("للشخص", "person")}
                    </span>
                  )}
                </div>

                <div className="card-body">
                  <p className="meta">
                    {[trip.categoryName, trip.maxParticipants && `${text("حتى", "Max")} ${trip.maxParticipants} ${text("مسافرين", "travelers")}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <h3><bdi>{trip.title}</bdi></h3>
                  {trip.description && <p className="dd-copy"><bdi>{trip.description}</bdi></p>}

                  <div className="card-foot">
                    {trip.guideName && (
                      <div className="guide-mini">
                        <span className="avatar">
                          {initials(trip.guideName)}
                        </span>
                        <strong>
                          <bdi>{trip.guideName}</bdi>
                        </strong>
                      </div>
                    )}
                    <span className="btn dd-dossier">
                      {text("تفاصيل الرحلة", "Full Dossier")}
                    </span>
                  </div>
                </div>
              </Link>
            ))}

          {shown.length === 0 && (
            <p role="status">
              {cat === null
                ? text(
                    "ما في رحلات متاحة حاليًا.",
                    "No trips are available right now.",
                  )
                : text(
                    "ما في رحلات ضمن هذا التصنيف حاليًا.",
                    "No trips in this category right now.",
                  )}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
