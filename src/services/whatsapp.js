/** Build the prefilled WhatsApp share URL used by the prototype. */
export function buildWhatsAppUrl(message, phoneNumber = "") {
  const phone = String(phoneNumber).replace(/\D/g, "");
  const base = phone ? "https://wa.me/" + phone : "https://wa.me/";
  return base + "?text=" + encodeURIComponent(String(message ?? ""));
}
