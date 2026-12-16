import { useEffect } from "react";

export default function PayPhoneBox({
  amount,
  clientTransactionId,
  reference,
  email,
  phoneNumber,
}) {
  useEffect(() => {
    const container = document.getElementById("pp-button");
    if (container) container.innerHTML = "";

    const amountInCents = Math.round(Number(amount || 0) * 100);
    if (amountInCents <= 0 || !window.PPaymentButtonBox) return;

    const cleanPhone = String(phoneNumber || "").replace(/\D/g, "");
    const formattedPhone = cleanPhone.startsWith("593")
      ? `+${cleanPhone}`
      : cleanPhone.startsWith("0")
      ? `+593${cleanPhone.slice(1)}`
      : cleanPhone
      ? `+593${cleanPhone}`
      : undefined;

    const ppb = new window.PPaymentButtonBox({
      token: import.meta.env.VITE_PAYPHONE_TOKEN,
      clientTransactionId: String(clientTransactionId).slice(0, 15),
      amount: amountInCents,
      amountWithoutTax: amountInCents,
      amountWithTax: 0,
      tax: 0,
      service: 0,
      tip: 0,
      currency: "USD",
      storeId: import.meta.env.VITE_PAYPHONE_STORE_ID,
      reference: reference || "Compra en LaBody Ecuador",
      lang: "es",
      defaultMethod: "card",
      timeZone: -5,
      ...(email ? { email } : {}),
      ...(formattedPhone ? { phoneNumber: formattedPhone } : {}),
    });

    ppb.render("pp-button");
  }, [amount, clientTransactionId, reference, email, phoneNumber]);

  return (
    <div
      id="pp-button"
      style={{ width: "100%", minHeight: 48, marginTop: 8, marginBottom: 8 }}
    />
  );
}
