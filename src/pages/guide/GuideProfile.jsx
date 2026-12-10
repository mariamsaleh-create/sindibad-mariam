import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { apiRequest } from "../../services/adminApi";
import { useSettings } from "../../context/SettingsContext";
import "./GuideProfile.css";

const maxExperienceYears = 60;
const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const maxImageSize = 5 * 1024 * 1024;

export default function GuideProfile() {
  const { isArabic } = useSettings();
  const t = (ar, en) => isArabic ? ar : en;
  const { token } = useOutletContext();
  const realSession = token && !token.startsWith("mock-token-");
  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState({ bio: "", experienceYears: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [photoStatus, setPhotoStatus] = useState("");
  const uploading = photoStatus === "uploading";

  useEffect(() => {
    if (!realSession) return;
    const controller = new AbortController();
    apiRequest("guide/profile", { token, signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setProfile(data);
          setDraft({ bio: data.bio, experienceYears: data.experienceYears });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("load");
      });
    return () => controller.abort();
  }, [realSession, token]);

  const experienceYears = Number(draft.experienceYears);
  const validExperience = String(draft.experienceYears).trim() !== ""
    && Number.isInteger(experienceYears) && experienceYears >= 0 && experienceYears <= maxExperienceYears;

  async function save(event) {
    event.preventDefault();
    if (!validExperience || uploading) return;
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const data = await apiRequest("guide/profile", {
        method: "PUT", token,
        body: { bio: draft.bio.trim(), experienceYears },
      });
      setProfile(data);
      setDraft({ bio: data.bio, experienceYears: data.experienceYears });
      setSaved(true);
    } catch {
      setError("save");
    } finally {
      setBusy(false);
    }
  }

  async function uploadPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy || uploading) return;

    if (!imageTypes.includes(file.type) || file.size === 0 || file.size > maxImageSize) {
      setPhotoStatus("invalid");
      return;
    }

    const body = new FormData();
    body.append("image", file);
    setPhotoStatus("uploading");

    try {
      const result = await apiRequest("profile/image", { method: "POST", token, body });
      if (!result?.profileImage) throw new Error("Missing profile image URL");
      setProfile((current) => ({
        ...current,
        personalInfo: { ...current.personalInfo, profileImage: result.profileImage },
      }));
      setPhotoStatus("saved");
    } catch {
      setPhotoStatus("error");
    }
  }

  const person = profile?.personalInfo;

  return (
    <section className="guide-profile">
      <h1>{t("ملف المرشد", "Guide profile")}</h1>
      {!realSession && <p><Link className="link" to="/login">{t("سجّل الدخول بحساب مرشد معتمد", "Sign in with an approved guide account")}</Link></p>}
      {realSession && !profile && !error && <p role="status">{t("جارٍ تحميل الملف…", "Loading profile…")}</p>}
      {error === "load" && <p role="alert">{t("تعذّر تحميل الملف. تأكّد إن الباك شغّال وإنك داخل بحساب مرشد معتمد.", "Could not load the profile. Check the backend and sign in with an approved guide account.")}</p>}
      {person && (
        <div className="guide-profile-grid">
          <section className="guide-profile-card">
            {person.profileImage && <img src={person.profileImage} alt="" />}
            <h2>{person.firstName} {person.lastName}</h2>
            <label>
              {person.profileImage ? t("تغيير الصورة الشخصية", "Change profile photo") : t("إضافة صورة شخصية", "Add profile photo")}
              <input type="file" accept={imageTypes.join(",")} onChange={uploadPhoto}
                disabled={busy || uploading} aria-describedby="guide-photo-formats" />
            </label>
            <small id="guide-photo-formats">{t("JPG أو PNG أو WebP، حتى ٥ ميغابايت", "JPG, PNG or WebP, up to 5 MB")}</small>
            {uploading && <p role="status">{t("جارٍ رفع الصورة…", "Uploading photo…")}</p>}
            {photoStatus === "saved" && <p role="status">{t("تم تحديث الصورة الشخصية.", "Profile photo updated.")}</p>}
            {photoStatus === "invalid" && <p role="alert">{t("اختاري صورة بالصيغة والحجم المسموحين.", "Choose an image in a supported format and size.")}</p>}
            {photoStatus === "error" && <p role="alert">{t("تعذّر رفع الصورة. جرّبي مرة ثانية.", "Could not upload the photo. Try again.")}</p>}
            <dl>
              <dt>{t("البريد الإلكتروني", "Email")}</dt><dd><bdi>{person.email}</bdi></dd>
              {person.phoneNumber && <><dt>{t("الهاتف", "Phone")}</dt><dd><bdi>{person.phoneNumber}</bdi></dd></>}
              {person.nationality && <><dt>{t("الجنسية", "Nationality")}</dt><dd>{person.nationality}</dd></>}
            </dl>
          </section>
          <form className="guide-profile-card" onSubmit={save}>
            <h2>{t("المعلومات المهنية", "Professional information")}</h2>
            <label>{t("نبذة عنك", "Bio")}
              <textarea rows="6" required maxLength={1000} value={draft.bio} disabled={busy}
                onChange={(event) => { setDraft({ ...draft, bio: event.target.value }); setSaved(false); }} />
            </label>
            <label>{t("سنوات الخبرة", "Years of experience")}
              <input type="number" min="0" max={maxExperienceYears} aria-describedby="guide-experience-limit" step="1" required value={draft.experienceYears} disabled={busy}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value !== "" && (!/^\d{1,2}$/.test(value) || Number(value) > maxExperienceYears)) return;
                  setDraft({ ...draft, experienceYears: value });
                  setSaved(false);
                }} />
              <small id="guide-experience-limit">{t("من ٠ إلى ٦٠ سنة", "0 to 60 years")}</small>
            </label>
            <button className="btn btn-blue" disabled={busy || uploading || !draft.bio.trim() || !validExperience}>
              {busy ? t("جارٍ الحفظ…", "Saving…") : t("حفظ التعديلات", "Save changes")}
            </button>
            {saved && <p role="status">{t("تم حفظ التعديلات.", "Changes saved.")}</p>}
            {error === "save" && <p role="alert">{t("تعذّر حفظ التعديلات. جرّب مرة ثانية.", "Could not save changes. Try again.")}</p>}
          </form>
        </div>
      )}
    </section>
  );
}
