import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

const customClass = {
  popup: "sindibad-swal-popup",
  title: "sindibad-swal-title",
  htmlContainer: "sindibad-swal-text",
  confirmButton: "sindibad-swal-confirm",
  cancelButton: "sindibad-swal-cancel",
};

export function showSindibadAlert({ icon, title, text, isArabic = false, confirmText }) {
  return Swal.fire({
    icon,
    title,
    text,
    confirmButtonText: confirmText ?? (isArabic ? "حسنًا" : "OK"),
    buttonsStyling: false,
    customClass,
    didOpen: (popup) => {
      popup.setAttribute("dir", isArabic ? "rtl" : "ltr");
    },
  });
}

export function confirmSindibadAction({
  title,
  text,
  confirmText,
  cancelText,
  isArabic = false,
}) {
  return Swal.fire({
    icon: "warning",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText ?? (isArabic ? "تأكيد" : "Confirm"),
    cancelButtonText: cancelText ?? (isArabic ? "إلغاء" : "Cancel"),
    buttonsStyling: false,
    customClass,
    reverseButtons: true,
    didOpen: (popup) => {
      popup.setAttribute("dir", isArabic ? "rtl" : "ltr");
    },
  });
}
