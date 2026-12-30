import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import {
  readProfileSession,
  updateProfileImage,
  deleteProfileImage,
  saveProfileImage,
} from "../services/profileService";
import { confirmSindibadAction, showSindibadAlert } from "../utils/sindibadAlert";
import "./Profile.css";

export default function Profile() {
  const { isArabic } = useSettings();
  const [session] = useState(readProfileSession);
  const [user, setUser] = useState(session?.user);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const requestLock = useRef(false);
  const text = (ar, en) => (isArabic ? ar : en);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!session) return <Navigate to="/login" replace />;

  const demo = session.token.startsWith("mock-token-");
  const image = file ? preview : user.profileImage;
  const roles = {
    tourist: text("مسافر", "Traveler"),
    guide: text("مرشد سياحي", "Tour guide"),
    admin: text("إدارة", "Administrator"),
  };

  function resetSelection() {
    setFile(null);
    setPreview("");
    if (inputRef.current) inputRef.current.value = "";
  }

  function selectImage(event) {
    const selected = event.target.files?.[0];
    if (!selected) return;
    resetSelection();
    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
      void showSindibadAlert({
        icon: "warning",
        title: text("صورة غير صالحة", "Invalid image"),
        text: text("اختار صورة JPG أو PNG أو WEBP.", "Choose a JPG, PNG or WEBP image."),
        isArabic,
      });
      return;
    }
    if (!selected.size || selected.size > 5 * 1024 * 1024) {
      void showSindibadAlert({
        icon: "warning",
        title: text("حجم الصورة كبير", "Image is too large"),
        text: text("اختار صورة غير فارغة بحجم لا يتجاوز 5 ميغابايت.", "Choose a non-empty image no larger than 5 MB."),
        isArabic,
      });
      return;
    }
    setFile(selected);
  }

  async function changeImage(remove) {
    if (requestLock.current || demo || (!remove && !file)) return;
    requestLock.current = true;
    setBusy(true);
    try {
      let profileImage = null;
      if (remove) await deleteProfileImage(session);
      else profileImage = await updateProfileImage(session, file);
      setUser(saveProfileImage(session, profileImage));
      resetSelection();
      void showSindibadAlert({
        icon: "success",
        title: remove ? text("تم حذف الصورة", "Photo deleted") : text("تم حفظ الصورة", "Photo saved"),
        text: remove
          ? text("تم حذف صورة الحساب بنجاح.", "Your profile photo was deleted successfully.")
          : text("تم حفظ صورة الحساب بنجاح.", "Your profile photo was saved successfully."),
        isArabic,
      });
    } catch (failure) {
      const status = failure.status;
      const key = status === 401 || status === 403 ? "auth" : status === 413 ? "size" : status === 400 ? "rejected" : "server";
      void showSindibadAlert({
        icon: "error",
        title: text("تعذّر تحديث الصورة", "Could not update photo"),
        text: errors[key],
        isArabic,
      });
    } finally {
      requestLock.current = false;
      setBusy(false);
    }
  }

  const errors = {
    type: text("اختار صورة JPG أو PNG أو WEBP.", "Choose a JPG, PNG or WEBP image."),
    size: text("اختار صورة غير فارغة بحجم لا يتجاوز 5 ميغابايت.", "Choose a non-empty image no larger than 5 MB."),
    auth: text("سجّل الدخول مجددًا بحساب حقيقي لتحديث الصورة.", "Sign in again with a real account to update your photo."),
    rejected: text("السيرفر رفض الطلب. للصورة الجديدة، جرّب صورة أصغر بأبعاد لا تتجاوز 6000 بكسل و12 ميغابكسل إجمالًا.", "The server rejected the request. For a new photo, try a smaller image within 6000 pixels per side and 12 megapixels total."),
    server: text("تعذّر إكمال الطلب. جرّب مجددًا وتأكد أن الباك إند شغّال.", "The request could not be completed. Try again and check that the backend is running."),
  };

  return (
    <main className="pf-page container">
      <header className="pf-heading">
        <h1>{text("ملفي الشخصي", "My profile")}</h1>
        <p>{text("بيانات حسابك وصورتك الشخصية.", "Your account details and profile photo.")}</p>
      </header>

      <div className="pf-layout">
        <section className="pf-photo" aria-labelledby="pf-photo-title">
          <h2 id="pf-photo-title">{text("الصورة الشخصية", "Profile photo")}</h2>
          <div className="pf-avatar">
            {image ? <img key={image} src={image} alt={text("الصورة الشخصية", "Profile photo")} /> : (
              <span aria-hidden="true">{(user.name || user.email).trim().slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <p id="pf-image-hint" className="pf-muted">{text("JPG أو PNG أو WEBP، حتى 5 ميغابايت.", "JPG, PNG or WEBP, up to 5 MB.")}</p>
          <label className="pf-file-label" htmlFor="pf-image">{text("اختيار صورة", "Choose photo")}</label>
          <input ref={inputRef} id="pf-image" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="pf-image-hint" disabled={busy} onChange={selectImage} />
          {file && <p className="pf-file-name"><bdi>{file.name}</bdi></p>}
          <div className="pf-actions">
            {file && (
              <>
                <button type="button" className="pf-primary" disabled={busy || demo} onClick={() => changeImage(false)}>
                  {busy ? text("جارٍ التنفيذ…", "Working…") : text("حفظ الصورة", "Save photo")}
                </button>
                <button type="button" disabled={busy} onClick={resetSelection}>{text("إلغاء الاختيار", "Cancel selection")}</button>
              </>
            )}
            {user.profileImage && (
              <button type="button" disabled={busy || demo} onClick={async () => {
                const confirmation = await confirmSindibadAction({
                  title: text("حذف الصورة؟", "Delete photo?"),
                  text: text("سيتم حذف صورة الحساب الحالية.", "Your current profile photo will be deleted."),
                  confirmText: text("حذف", "Delete"),
                  isArabic,
                });
                if (confirmation.isConfirmed) changeImage(true);
              }}>{text("حذف الصورة", "Delete photo")}</button>
            )}
          </div>
          {demo && <p className="pf-feedback">{text("هذا حساب تجريبي. سجّل الدخول بحساب الباك إند لحفظ الصورة.", "This is a demo account. Sign in with your backend account to save a photo.")} <Link to="/login">{text("تسجيل الدخول", "Sign in")}</Link></p>}
        </section>

        <section className="pf-details" aria-labelledby="pf-details-title">
          <h2 id="pf-details-title">{text("بيانات الحساب", "Account details")}</h2>
          <dl>
            <div><dt>{text("الاسم", "Name")}</dt><dd><bdi>{user.name}</bdi></dd></div>
            <div><dt>{text("البريد الإلكتروني", "Email")}</dt><dd><bdi>{user.email}</bdi></dd></div>
            <div><dt>{text("نوع الحساب", "Account type")}</dt><dd>{roles[user.role] || user.role}</dd></div>
            {user.phoneNumber && <div><dt>{text("الهاتف", "Phone")}</dt><dd><bdi>{user.phoneNumber}</bdi></dd></div>}
          </dl>
        </section>
      </div>
    </main>
  );
}
