import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { apiRequest } from "../../services/adminApi";
import { useSettings } from "../../context/SettingsContext";
import { showSindibadAlert } from "../../utils/sindibadAlert";
import "./GuideProfile.css";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const maxImageSize = 5 * 1024 * 1024;

function draftFrom(person = {}) {
  return {
    firstName: person.firstName ?? "",
    lastName: person.lastName ?? "",
    phoneNumber: person.phoneNumber ?? "",
    gender: person.gender ?? "",
    dateOfBirth: person.dateOfBirth ?? "",
    nationality: person.nationality ?? "",
  };
}

export default function GuideProfile() {
  const { isArabic } = useSettings();
  const t = (ar, en) => (isArabic ? ar : en);
  const { token } = useOutletContext();
  const realSession = token && !token.startsWith("mock-token-");
  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState(draftFrom());
  const [busy, setBusy] = useState(false);
  const [photoStatus, setPhotoStatus] = useState("");
  const uploading = photoStatus === "uploading";

  useEffect(() => {
    if (!realSession) return;
    const controller = new AbortController();
    apiRequest("profile", { token, signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setProfile(data);
          setDraft(draftFrom(data));
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          showSindibadAlert({
            icon: "error",
            title: isArabic ? "تعذّر تحميل الملف" : "Could not load the profile",
            text: isArabic ? "تأكّد إن الباك شغّال." : "Check that the backend is running.",
            isArabic,
          });
        }
      });
    return () => controller.abort();
  }, [realSession, token, isArabic]);

  async function save(event) {
    event.preventDefault();
    if (!draft.firstName.trim() || !draft.lastName.trim() || busy || uploading) return;
    setBusy(true);
    try {
      const data = await apiRequest("profile", {
        method: "PUT",
        token,
        body: {
          firstName: draft.firstName.trim(),
          lastName: draft.lastName.trim(),
          phoneNumber: draft.phoneNumber.trim(),
          gender: draft.gender.trim(),
          dateOfBirth: draft.dateOfBirth || null,
          nationality: draft.nationality.trim(),
        },
      });
      setProfile(data);
      setDraft(draftFrom(data));
      showSindibadAlert({
        icon: "success",
        title: t("تم الحفظ", "Changes saved"),
        text: t("تم تحديث بيانات الحساب بنجاح.", "Your account details were updated successfully."),
        isArabic,
      });
    } catch (error) {
      showSindibadAlert({
        icon: "error",
        title: t("تعذّر الحفظ", "Could not save changes"),
        text: error.message,
        isArabic,
      });
    } finally {
      setBusy(false);
    }
  }

  async function uploadPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy || uploading) return;

    if (!imageTypes.includes(file.type) || file.size === 0 || file.size > maxImageSize) {
      showSindibadAlert({
        icon: "warning",
        title: t("صورة غير صالحة", "Invalid image"),
        text: t("اختَر صورة JPG أو PNG أو WebP بحجم لا يتجاوز ٥ ميغابايت.", "Choose a JPG, PNG or WebP image up to 5 MB."),
        isArabic,
      });
      return;
    }

    const body = new FormData();
    body.append("image", file);
    setPhotoStatus("uploading");
    try {
      const result = await apiRequest("profile/image", { method: "POST", token, body });
      if (!result?.profileImage) throw new Error("Missing profile image URL");
      setProfile((current) => ({ ...current, profileImage: result.profileImage }));
      showSindibadAlert({
        icon: "success",
        title: t("تم تحديث الصورة", "Photo updated"),
        text: t("تم حفظ الصورة الشخصية بنجاح.", "Your profile photo was saved successfully."),
        isArabic,
      });
    } catch (error) {
      showSindibadAlert({
        icon: "error",
        title: t("تعذّر رفع الصورة", "Could not upload the photo"),
        text: error.message,
        isArabic,
      });
    } finally {
      setPhotoStatus("");
    }
  }

  return (
    <section className="guide-profile">
      <h1>{t("ملف المرشد", "Guide profile")}</h1>
      {!realSession && <p><Link className="link" to="/login">{t("سجّل الدخول بحساب مرشد", "Sign in with a guide account")}</Link></p>}
      {realSession && !profile && <p role="status">{t("جارٍ تحميل الملف…", "Loading profile…")}</p>}
      {profile && (
        <div className="guide-profile-grid">
          <section className="guide-profile-card">
            <div className="guide-photo-upload">
              <label
                className={`guide-photo-picker${busy || uploading ? " is-disabled" : ""}`}
                htmlFor="guide-profile-photo"
                aria-label={profile.profileImage ? t("تغيير الصورة الشخصية", "Change profile photo") : t("إضافة صورة شخصية", "Add profile photo")}
              >
                {profile.profileImage ? <img src={profile.profileImage} alt="" /> : <span className="guide-photo-placeholder" aria-hidden="true">👤</span>}
                <span className="guide-photo-add" aria-hidden="true">+</span>
                <input id="guide-profile-photo" className="guide-photo-input" type="file" accept={imageTypes.join(",")} onChange={uploadPhoto} disabled={busy || uploading} />
              </label>
              <p className="guide-photo-caption">{profile.profileImage ? t("اضغط على الصورة لتغييرها", "Click the photo to change it") : t("اضغط على + لإضافة صورة", "Click + to add a photo")}</p>
            </div>
            <h2>{profile.firstName} {profile.lastName}</h2>
            {uploading && <p role="status">{t("جارٍ رفع الصورة…", "Uploading photo…")}</p>}
            <dl>
              <dt>{t("البريد الإلكتروني", "Email")}</dt><dd><bdi>{profile.email}</bdi></dd>
              {profile.phoneNumber && <><dt>{t("الهاتف", "Phone")}</dt><dd><bdi>{profile.phoneNumber}</bdi></dd></>}
              {profile.nationality && <><dt>{t("الجنسية", "Nationality")}</dt><dd>{profile.nationality}</dd></>}
            </dl>
          </section>
          <form className="guide-profile-card" onSubmit={save}>
            <h2>{t("بيانات الحساب", "Account details")}</h2>
            <label>{t("الاسم الأول", "First name")}
              <input required maxLength={50} value={draft.firstName} disabled={busy} onChange={(event) => setDraft({ ...draft, firstName: event.target.value })} />
            </label>
            <label>{t("اسم العائلة", "Last name")}
              <input required maxLength={50} value={draft.lastName} disabled={busy} onChange={(event) => setDraft({ ...draft, lastName: event.target.value })} />
            </label>
            <label>{t("الهاتف", "Phone")}
              <input maxLength={20} value={draft.phoneNumber} disabled={busy} onChange={(event) => setDraft({ ...draft, phoneNumber: event.target.value })} />
            </label>
            <label>{t("الجنس", "Gender")}
              <input maxLength={20} value={draft.gender} disabled={busy} onChange={(event) => setDraft({ ...draft, gender: event.target.value })} />
            </label>
            <label>{t("تاريخ الميلاد", "Date of birth")}
              <input type="date" value={draft.dateOfBirth} disabled={busy} onChange={(event) => setDraft({ ...draft, dateOfBirth: event.target.value })} />
            </label>
            <label>{t("الجنسية", "Nationality")}
              <input maxLength={50} value={draft.nationality} disabled={busy} onChange={(event) => setDraft({ ...draft, nationality: event.target.value })} />
            </label>
            <button className="btn btn-blue" disabled={busy || uploading || !draft.firstName.trim() || !draft.lastName.trim()}>
              {busy ? t("جارٍ الحفظ…", "Saving…") : t("حفظ التعديلات", "Save changes")}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
