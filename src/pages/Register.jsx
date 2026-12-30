import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SiteSettings from "../components/SiteSettings";
import { useSettings } from "../context/SettingsContext";
import {
  activateGuideSubscription,
  registerTourist,
  registerGuide,
} from "../services/authService";
import {
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  parsePhoneNumberFromString,
  validatePhoneNumberLength,
} from "libphonenumber-js/max";
import phoneExamples from "libphonenumber-js/mobile/examples";
import { showSindibadAlert } from "../utils/sindibadAlert";
import "./Register.css";

function normalizePhoneDigits(input) {
  return input.replace(/[٠-٩۰-۹]/g, (digit) => {
    const point = digit.charCodeAt(0);
    return String(point >= 0x06f0 ? point - 0x06f0 : point - 0x0660);
  });
}

function limitPhoneLength(input, country) {
  let value = normalizePhoneDigits(input);
  while (value && validatePhoneNumberLength(value, country) === "TOO_LONG") {
    value = value.slice(0, -1);
  }
  return value;
}

function checkPhone(input, country) {
  const value = normalizePhoneDigits(input).trim();
  if (!value) return { error: "required" };
  if (!/^[+\d\s().-]+$/.test(value)) return { error: "invalid" };
  const lengthError = validatePhoneNumberLength(value, country);
  if (lengthError === "TOO_SHORT") return { error: "short" };
  if (lengthError === "TOO_LONG") return { error: "long" };
  const parsed = parsePhoneNumberFromString(value, {
    defaultCountry: country,
    extract: false,
  });
  if (!parsed || !parsed.isValid()) return { error: "invalid" };
  if (parsed.country !== country) return { error: "country" };
  // The current backend stores phone_number in varchar(10), so send the
  // national digits rather than the longer E.164 value (+962...).
  const nationalNumber = parsed.nationalNumber.replace(/\D/g, "");
  if (nationalNumber.length > 10) return { error: "long" };
  return { number: parsed.number, nationalNumber };
}

function NationalitySelect({ choices, language, value, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef(null);
  const id = useId();
  const isArabic = language === "ar";
  const selected = choices.find((item) => item.code === value);
  const options = choices.filter((item) =>
    [item.label, item.english].some((label) =>
      label
        .normalize("NFKD")
        .toLowerCase()
        .includes(query.normalize("NFKD").toLowerCase()),
    ),
  );
  const activeIndex = Math.min(active, Math.max(0, options.length - 1));

  useEffect(() => {
    function close(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  useEffect(() => {
    if (open)
      document
        .getElementById(id + "-" + activeIndex)
        ?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, id]);

  function choose(item) {
    onChange(item.code);
    setQuery(item.label);
    setOpen(false);
  }

  return (
    <div className="rg-nationality" ref={root}>
      <label htmlFor={id}>
        {isArabic ? "الجنسية (اختيارية)" : "Nationality (optional)"}
      </label>
      <input
        id={id}
        name="nationalitySearch"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={id + "-options"}
        aria-activedescendant={
          open && options.length ? id + "-" + activeIndex : undefined
        }
        value={open ? query : selected?.label || query}
        disabled={disabled}
        placeholder={
          isArabic
            ? "اختَر دولة أو ابحث باسمها"
            : "Select or search for a country"
        }
        onFocus={() => {
          setQuery("");
          setActive(0);
          setOpen(true);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          onChange("");
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            setActive((current) =>
              Math.max(
                0,
                Math.min(
                  options.length - 1,
                  current + (event.key === "ArrowDown" ? 1 : -1),
                ),
              ),
            );
          } else if (event.key === "Enter" && open) {
            event.preventDefault();
            if (options[activeIndex]) choose(options[activeIndex]);
          } else if (event.key === "Escape" || event.key === "Tab") {
            setOpen(false);
          }
        }}
      />
      {open && (
        <ul
          id={id + "-options"}
          role="listbox"
          className="rg-country-options"
          aria-label={
            isArabic ? "الدول والأقاليم" : "Countries and territories"
          }
        >
          {options.length ? (
            options.map((item, index) => (
              <li
                id={id + "-" + index}
                key={item.code}
                role="option"
                aria-selected={item.code === value}
                className={index === activeIndex ? "rg-option-active" : ""}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(item)}
              >
                {item.label}
              </li>
            ))
          ) : (
            <li className="rg-no-option">
              {isArabic ? "ما في دولة مطابقة." : "No matching country."}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

export default function Register() {
  const { isArabic } = useSettings();
  const text = (ar, en) => (isArabic ? ar : en);
  const navigate = useNavigate();
  const [kind, setKind] = useState("tourist");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);
  const [guideSubscription, setGuideSubscription] = useState(null);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const phoneRef = useRef(null);
  const [phoneCountry, setPhoneCountry] = useState("JO");
  const [phoneValue, setPhoneValue] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [nationalityCode, setNationalityCode] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");

  const countryNames = new Intl.DisplayNames([isArabic ? "ar" : "en"], {
    type: "region",
  });

  const nationalityNames = new Intl.DisplayNames(["en"], { type: "region" });
  const countryCodes = [
    ...getCountries().filter((code) => !["AC", "TA", "XK"].includes(code)),
    "AQ",
    "BV",
    "GS",
    "HM",
    "PN",
    "TF",
    "UM",
  ];
  const nationalityChoices = [...new Set(countryCodes)]
    .map((code) => ({
      code,
      label: countryNames.of(code),
      english: nationalityNames.of(code),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, isArabic ? "ar" : "en"));
  const phoneResult = checkPhone(phoneValue, phoneCountry);
  const example = getExampleNumber(phoneCountry, phoneExamples);
  const phoneMessages = {
    required: text("أدخل رقم الهاتف.", "Enter your phone number."),
    short: text(
      "الرقم أقصر من المسموح للدولة المختارة.",
      "The number is too short for the selected country.",
    ),
    long: text(
      "الرقم أطول من المسموح للدولة المختارة.",
      "The number is too long for the selected country.",
    ),
    invalid: text(
      "راجع الرقم؛ طوله أو صيغته غير صحيحة للدولة المختارة.",
      "Check the number. Its length or format is invalid for the selected country.",
    ),
    country: text(
      "رمز الرقم أو صيغته يخص دولة أخرى. غيّر الدولة المختارة أو صحّح الرقم.",
      "The number belongs to another country. Change the selected country or correct the number.",
    ),
  };
  const phoneError = phoneTouched ? phoneMessages[phoneResult.error] : "";

  const errors = {
    NETWORK: text(
      "تعذّر الاتصال بالسيرفر. تأكد أن الباك شغّال.",
      "Could not reach the server. Check that the backend is running.",
    ),
    TIMEOUT: text(
      "انتهت مهلة الطلب. جرّب تسجيل الدخول للتحقق إذا تم إنشاء الحساب قبل إعادة التسجيل.",
      "The request timed out. Try signing in to check whether the account was created before registering again.",
    ),
    SERVER: text(
      "حدث خطأ في السيرفر أثناء التسجيل. راجع سجل الباك.",
      "The server could not complete registration. Check the backend logs.",
    ),
    RESPONSE: text(
      "ردّ السيرفر غير متوقّع. تحقّق من إصدار الباك.",
      "Unexpected server response. Check the backend version.",
    ),
    VALIDATION: text(
      "راجع الحقول المطلوبة وحدودها. السيرفر رفض بعض البيانات.",
      "Check the required fields and their limits. The server rejected some values.",
    ),
    FORBIDDEN: text(
      "السيرفر رفض طلب التسجيل. راجع إعدادات الصلاحيات.",
      "The server denied registration. Check backend permissions.",
    ),

    EMAIL: text(
      "هذا البريد مستخدم. جرّب تسجيل الدخول أو استخدم بريدًا آخر.",
      "This email is already registered. Sign in or use another email.",
    ),
    PHONE: text(
      "رقم الهاتف مستخدم لحساب آخر.",
      "This phone number is already registered.",
    ),
    INVALID: text(
      "راجع البيانات المطلوبة وحدودها.",
      "Check the required fields and their limits.",
    ),
    STORAGE: text(
      "تعذّر حفظ بيانات التجربة في المتصفح.",
      "The browser could not save your demo account.",
    ),
  };

  async function submit(event) {
    event.preventDefault();
    if (lock.current) return;
    const form = new FormData(event.currentTarget);
    const value = (name) => String(form.get(name) || "").trim();
    setPhoneTouched(true);
    if (phoneResult.error) {
      phoneRef.current?.focus();
      return;
    }
    const search = value("nationalitySearch");
    if (search && !nationalityCode) {
      setError(
        text(
          "اختَر الجنسية من نتائج القائمة، أو اترك الحقل فارغًا.",
          "Select a country from the list, or leave the field empty.",
        ),
      );
      return;
    }
    const hasBirthday = Boolean(birthDay || birthMonth || birthYear);
    const dateOfBirth = hasBirthday
      ? birthYear +
        "-" +
        birthMonth.padStart(2, "0") +
        "-" +
        birthDay.padStart(2, "0")
      : null;
    if (hasBirthday) {
      const date = new Date(dateOfBirth + "T00:00:00");
      if (
        !/^\d{4}$/.test(birthYear) ||
        Number(birthYear) < 1 ||
        !birthMonth ||
        !birthDay ||
        Number.isNaN(date.getTime()) ||
        date.getFullYear() !== Number(birthYear) ||
        date.getMonth() + 1 !== Number(birthMonth) ||
        date.getDate() !== Number(birthDay)
      ) {
        setError(
          text(
            "أدخل تاريخ ميلاد صحيحًا، والسنة من 4 أرقام.",
            "Enter a valid birth date with a four-digit year.",
          ),
        );
        return;
      }
    }
    const personalInfo = {
      firstName: value("firstName"),
      lastName: value("lastName"),
      email: value("email"),
      password: String(form.get("password") || ""),
      phoneNumber: phoneResult.nationalNumber,
      gender: value("gender"),
      dateOfBirth,
      nationality: nationalityCode
        ? nationalityNames.of(nationalityCode)
        : null,
    };
    setError("");
    lock.current = true;
    setBusy(true);
    try {
      if (kind === "guide") {
        const certificate = form.get("experienceCertificate");
        if (!(certificate instanceof File) || !certificate.size) {
          setError(text("أرفق شهادة الخبرة للمتابعة.", "Attach your experience certificate to continue."));
          return;
        }
        const result = await registerGuide({
          personalInfo,
          bio: value("bio"),
          experienceYears: Number(form.get("experienceYears")),
          subscriptionType: value("subscriptionType"),
          experienceCertificate: certificate,
        });
        setGuideSubscription({
          subscriptionId: result.subscriptionId,
          email: personalInfo.email,
          password: personalInfo.password,
        });
        setPending(true);
      } else {
        const { token, user } = await registerTourist(personalInfo);
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
        navigate("/profile", { replace: true });
      }
    } catch (failure) {
      const message =
        errors[failure.code] ||
          text(
            "تعذّر إكمال التسجيل. جرّب مجددًا وتأكد أن المتصفح يسمح بحفظ الجلسة.",
            "Registration could not be completed. Try again and allow browser session storage.",
          );
      setError(message);
      void showSindibadAlert({
        icon: "error",
        title: text("فشل التسجيل", "Registration failed"),
        text: message,
        isArabic,
      });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function activateSubscription() {
    if (!guideSubscription?.subscriptionId || activating) return;
    setActivating(true);
    setError("");
    try {
      const { token, user } = await activateGuideSubscription(
        guideSubscription.subscriptionId,
        guideSubscription.email,
        guideSubscription.password,
      );
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      navigate("/guide", { replace: true });
    } catch (failure) {
      const message =
        errors[failure.code] ||
          text("تعذّر تفعيل الاشتراك. جرّب مرة ثانية.", "Could not activate the subscription. Try again.");
      setError(message);
      void showSindibadAlert({
        icon: "error",
        title: text("تعذّر تفعيل الاشتراك", "Could not activate subscription"),
        text: message,
        isArabic,
      });
    } finally {
      setActivating(false);
    }
  }

  return (
    <main className="rg-page">
      <header className="rg-top container">
        <Link to="/">{text("العودة للرئيسية", "Back to home")}</Link>
        <SiteSettings />
      </header>
      <div className="rg-card ">
        <h1>
          {pending
            ? text("طلب انضمامك قيد المراجعة", "Your application is pending")
            : text("ابدأ رحلتك مع سندباد", "Join Sindibad")}
        </h1>
        <p className="rg-demo">
          {text(
            "أنشئ حسابك لبدء رحلتك، أو قدّم طلب انضمام كمرشد.",
            "Create your travel account or apply to join as a guide.",
          )}
        </p>
        {pending ? (
          <>
            <p>
              {text(
                "تم إنشاء طلب المرشد. فعّل الاشتراك التجريبي حتى تقدر تدخل إلى لوحة المرشد.",
                "Your guide application was created. Activate the subscription to open the guide dashboard.",
              )}
            </p>
            {guideSubscription?.subscriptionId && (
              <button type="button" className="rg-submit" onClick={activateSubscription} disabled={activating}>
                {activating
                  ? text("جارٍ تفعيل الاشتراك…", "Activating subscription…")
                  : text("تفعيل الاشتراك", "Activate subscription")}
              </button>
            )}
            {error && <p className="rg-error" role="alert">{error}</p>}
            <Link className="rg-signin" to="/login">
              {text("العودة لتسجيل الدخول", "Back to sign in")}
            </Link>
          </>
        ) : (
          <form onSubmit={submit}>
            <fieldset disabled={busy} className="rg-fields">
              <legend className="rg-kind-title">
                {text("كيف حاب تستخدم سندباد؟", "How would you like to join?")}
              </legend>
              <div className="rg-kinds">
                <label>
                  <input
                    type="radio"
                    name="accountKind"
                    checked={kind === "tourist"}
                    onChange={() => setKind("tourist")}
                  />
                  {text("مسافر", "Traveler")}
                </label>
                <label>
                  <input
                    type="radio"
                    name="accountKind"
                    checked={kind === "guide"}
                    onChange={() => setKind("guide")}
                  />
                  {text("مرشد سياحي", "Tour guide")}
                </label>
              </div>

              <div className="rg-grid">
                <label>
                  {text("الاسم الأول", "First name")}
                  <input
                    name="firstName"
                    autoComplete="given-name"
                    required
                    maxLength={50}
                  />
                </label>
                <label>
                  {text("اسم العائلة", "Last name")}
                  <input
                    name="lastName"
                    autoComplete="family-name"
                    required
                    maxLength={50}
                  />
                </label>
                <fieldset className="rg-birthday">
                  <legend>
                    {text(
                      "تاريخ الميلاد (اختياري)",
                      "Date of birth (optional)",
                    )}
                  </legend>
                  <div>
                    <label>
                      {text("اليوم", "Day")}
                      <select
                        autoComplete="bday-day"
                        value={birthDay}
                        onChange={(event) => setBirthDay(event.target.value)}
                      >
                        <option value="">—</option>
                        {Array.from(
                          { length: 31 },
                          (_, index) => index + 1,
                        ).map((day) => (
                          <option key={day} value={day}>
                            {day}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {text("الشهر", "Month")}
                      <select
                        autoComplete="bday-month"
                        value={birthMonth}
                        onChange={(event) => setBirthMonth(event.target.value)}
                      >
                        <option value="">—</option>
                        {Array.from(
                          { length: 12 },
                          (_, index) => index + 1,
                        ).map((month) => (
                          <option key={month} value={month}>
                            {month}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {text("السنة", "Year")}
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="bday-year"
                        value={birthYear}
                        maxLength={4}
                        placeholder="YYYY"
                        dir="ltr"
                        onChange={(event) =>
                          setBirthYear(
                            normalizePhoneDigits(event.target.value)
                              .replace(/\D/g, "")
                              .slice(0, 4),
                          )
                        }
                      />
                    </label>
                  </div>
                </fieldset>
                <fieldset className="rg-gender">
                  <legend>{text("الجنس", "Gender")}</legend>
                  <div>
                    <label>
                      <input type="radio" name="gender" value="Male" required />
                      <span>{text("ذكر", "Male")}</span>
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="gender"
                        value="Female"
                        required
                      />
                      <span>{text("أنثى", "Female")}</span>
                    </label>
                  </div>
                </fieldset>
                <label className="rg-wide">
                  {text("البريد الإلكتروني", "Email")}
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    dir="ltr"
                    required
                    maxLength={100}
                  />
                </label>
                <label className="rg-wide">
                  {text("كلمة المرور", "Password")}
                  <input
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    aria-describedby="rg-password-hint"
                  />
                  <small id="rg-password-hint">
                    {text("8 أحرف على الأقل.", "At least 8 characters.")}
                  </small>
                </label>
                <NationalitySelect
                  choices={nationalityChoices}
                  language={isArabic ? "ar" : "en"}
                  value={nationalityCode}
                  onChange={(countryCode) => {
                    setNationalityCode(countryCode);

                    if (getCountries().includes(countryCode)) {
                      setPhoneCountry(countryCode);
                      setPhoneTouched(Boolean(phoneValue));
                    }
                  }}
                  disabled={busy}
                />

                <div className="rg-phone-field rg-wide">
                  <label htmlFor="rg-phone">
                    {text("رقم الهاتف", "Phone number")}
                  </label>
                  <div className="rg-phone-control" dir="ltr">
                    <span className="rg-phone-prefix">
                      +{getCountryCallingCode(phoneCountry)}
                    </span>
                    <input
                      ref={phoneRef}
                      id="rg-phone"
                      type="tel"
                      autoComplete="tel-national"
                      inputMode="tel"
                      value={phoneValue}
                      onChange={(event) => {
                        setPhoneValue(
                          limitPhoneLength(event.target.value, phoneCountry),
                        );
                      }}
                      onBlur={() => setPhoneTouched(true)}
                      placeholder={
                        example?.formatNational() ||
                        text("أدخل الرقم", "Enter number")
                      }
                      aria-required="true"
                      aria-invalid={Boolean(phoneError)}
                      aria-describedby="rg-phone-help rg-phone-error"
                    />
                  </div>
                  <small id="rg-phone-help">
                    {text(
                      "اكتب الرقم المحلي، أو الصق الرقم كاملًا مع رمز الدولة.",
                      "Enter a local number, or paste the full international number.",
                    )}
                  </small>
                  <small
                    id="rg-phone-error"
                    className="rg-phone-error"
                    aria-live="polite"
                  >
                    {phoneError || ""}
                  </small>
                </div>

                {kind === "guide" && (
                  <>
                    <label>
                      {text("سنوات الخبرة", "Years of experience")}
                      <select name="experienceYears" defaultValue="" required>
                        <option value="" disabled>
                          {text(
                            "اختَر سنوات الخبرة",
                            "Select years of experience",
                          )}
                        </option>
                        {Array.from({ length: 51 }, (_, years) => (
                          <option key={years} value={years}>
                            {years}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {text("نوع الاشتراك", "Subscription type")}
                      <select name="subscriptionType" defaultValue="" required>
                        <option value="" disabled>
                          {text("اختَر نوع الاشتراك", "Select a subscription")}
                        </option>
                        <option value="MONTHLY">{text("شهري - 20 دينار", "Monthly - JOD 20")}</option>
                        <option value="YEARLY">{text("سنوي - 100 دينار", "Yearly - JOD 100")}</option>
                      </select>
                    </label>
                    <label>
                      {text("شهادة الخبرة", "Experience certificate")}
                      <input name="experienceCertificate" type="file" accept=".pdf,.jpg,.jpeg,.png" required />
                      <small>{text("PDF أو صورة.", "PDF or image file.")}</small>
                    </label>
                    <label className="rg-wide">
                      {text("نبذة عنك", "About you")}
                      <textarea name="bio" required maxLength={1000} rows={4} />
                      <small>
                        {text("حتى 1000 حرف.", "Up to 1000 characters.")}
                      </small>
                    </label>
                  </>
                )}
              </div>
              {error && (
                <p className="rg-error" role="alert">
                  {error}
                </p>
              )}
              <button type="submit" className="rg-submit">
                {busy
                  ? text("جارٍ الحفظ…", "Saving…")
                  : kind === "guide"
                    ? text("إرسال طلب الانضمام", "Submit application")
                    : text("إنشاء حساب", "Create account")}
              </button>
            </fieldset>
          </form>
        )}
        {!pending && (
          <p className="rg-signin">
            {text("عندك حساب؟", "Already registered?")}{" "}
            <Link to="/login">{text("سجّل دخولك", "Sign in")}</Link>
          </p>
        )}
      </div>
    </main>
  );
}
