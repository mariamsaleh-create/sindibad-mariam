import { Link } from "react-router-dom";
import { useSettings } from "../../context/SettingsContext";
import { useAdminData } from "../admin/useAdminData";

function GuideActivity({ guideId, isArabic }) {
  const t = (ar, en) => (isArabic ? ar : en);
  const trips = useAdminData(`trips/guide/${guideId}`);
  const earnings = useAdminData(`earnings/guide/${guideId}/total`);
  const locale = isArabic ? "ar-JO" : "en-US";
  const amount = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });

  return (
    <>
      <section className="ad-card">
        <h2>{t("إجمالي أرباحي", "My total earnings")}</h2>
        {earnings.loading && (
          <p role="status">{t("جارٍ التحميل…", "Loading earnings…")}</p>
        )}
        {earnings.error && (
          <p role="alert">
            {t("تعذّر تحميل الأرباح.", "Could not load earnings.")}
          </p>
        )}
        {earnings.data != null && (
          <p className="ad-big">{amount.format(earnings.data)}</p>
        )}
        <p className="ad-sub">
          {t("حصتك من الدفعات المسجّلة", "Your share of recorded payments")}
        </p>
      </section>
      <section className="ad-card">
        <h2>{t("رحلاتي", "My trips")}</h2>
        <p className="ad-sub">
          {t("الرحلات المسندة إلك", "Trips assigned to you")}
        </p>
        {trips.loading && (
          <p role="status">{t("جارٍ تحميل الرحلات…", "Loading trips…")}</p>
        )}
        {trips.error && (
          <p role="alert">
            {t("تعذّر تحميل الرحلات.", "Could not load trips.")}
          </p>
        )}
        {trips.data?.length === 0 && (
          <p>
            {t(
              "ما في رحلات مسندة إلك حاليًا.",
              "No trips are assigned to you yet.",
            )}
          </p>
        )}
        {trips.data?.length > 0 && (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th scope="col">{t("الرحلة", "Trip")}</th>
                  <th scope="col">{t("الانطلاق", "Departure")}</th>
                  <th scope="col">{t("السعة", "Capacity")}</th>
                  <th scope="col">{t("الحالة", "Status")}</th>
                </tr>
              </thead>
              <tbody>
                {trips.data.map((trip) => (
                  <tr key={trip.tripId}>
                    <td>
                      <Link className="ad-link" to={`/trips/${trip.tripId}`}>
                        {trip.title}
                      </Link>
                    </td>
                    <td>
                      <bdi>{trip.startDate?.replace("T", " ") || "—"}</bdi>
                    </td>
                    <td>{trip.maxParticipants ?? "—"}</td>
                    <td>{trip.tripStatus || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export default function GuideOverview() {
  const { isArabic } = useSettings();
  const { data, loading, error, reload } = useAdminData("guide/profile");
  const t = (ar, en) => (isArabic ? ar : en);
  return (
    <>
      <header className="ad-head">
        <h1>{t("لوحة المرشد", "Guide overview")}</h1>
      </header>
      {loading && (
        <p role="status">
          {t("جارٍ تحميل لوحة المرشد…", "Loading your dashboard…")}
        </p>
      )}
      {(error || (data && data.guideId == null)) && (
        <div className="ad-card">
          <p role="alert">
            {t(
              "تعذّر تحميل لوحة المرشد. تأكّد إن الباك محدّث وشغّال.",
              "Could not load your dashboard. Check that the updated backend is running.",
            )}
          </p>
          <button type="button" className="ad-ghost" onClick={reload}>
            {t("إعادة المحاولة", "Try again")}
          </button>
        </div>
      )}
      {data?.guideId != null && (
        <GuideActivity guideId={data.guideId} isArabic={isArabic} />
      )}
    </>
  );
}
