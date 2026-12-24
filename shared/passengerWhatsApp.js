export function normalizePhone(value) {
  if (!value) return "";
  let phone = String(value).replace(/\D/g, "");
  if (phone.startsWith("00")) phone = phone.slice(2);
  if (phone.length === 10 && phone.startsWith("5")) phone = `90${phone}`;
  if (phone.length === 11 && phone.startsWith("0")) phone = `90${phone.slice(1)}`;
  return /^[1-9]\d{6,14}$/.test(phone) ? phone : "";
}

export function createPassengerMessage(transfer, trackingUrl = "") {
  const template = getMeetingTemplate(transfer);
  if (!template?.text?.trim()) {
    throw new Error("Bu tedarikçi için buluşma mesajı tanımlanmamış.");
  }
  const values = {
    name: transfer.passenger_name || "-",
    reference: transfer.booking_reference || "-",
    date: formatVoucherDate(transfer.pickup_time),
    time: formatVoucherTime(transfer.pickup_time),
    flight: transfer.flight_number || "-",
    pickup: transfer.pickup || transfer.pickup_location?.name || "-",
    dropoff: transfer.dropoff || transfer.dropoff_location?.name || "-",
  };
  const message = template.text.replace(/\{(name|reference|date|time|flight|pickup|dropoff)\}/g, (_, key) => values[key]);
  return [
    message,
    ...(template.photo_url ? ["", "Meeting point photo:", template.photo_url] : []),
    ...(trackingUrl ? ["", "Track your vehicle live:", trackingUrl] : []),
  ].join("\n");
}

export function getMeetingTemplate(transfer) {
  const templates = transfer.meeting_templates || transfer.supplier_company?.metadata?.meeting_templates;
  const key = isSabihaAirportPickup(transfer) ? "saw"
    : isIstanbulAirportPickup(transfer) ? "ist"
      : !isAirportPickup(transfer) && isIstanbulAirportDropoff(transfer) ? "departure" : null;
  return key ? templates?.[key] : null;
}

export function createDiyarTemplates() {
  const base = {
    passenger_name: "{name}", booking_reference: "{reference}", flight_number: "{flight}",
    pickup: "Istanbul Airport (IST)", dropoff: "{dropoff}", pickup_time: "2026-10-11T21:30:00Z",
  };
  return Object.fromEntries([
    ["ist", base],
    ["saw", { ...base, pickup: "Sabiha Gökçen (SAW)" }],
    ["departure", { ...base, pickup: "{pickup}", dropoff: "Istanbul Airport (IST)" }],
  ].map(([key, transfer]) => {
    const text = createDiyarMessage(transfer)
      .replaceAll("12.10.2026", "{date}")
      .replaceAll("12 October 2026", "{date}")
      .replaceAll("12 Eki 2026 00:30", "{date} {time}")
      .replaceAll("00:30", "{time}")
      .replaceAll(transfer.pickup === "{pickup}" ? "Istanbul Airport (IST)" : transfer.pickup,
        transfer.pickup === "{pickup}" ? "{dropoff}" : "{pickup}");
    return [key, { text, photo_url: null }];
  }));
}

function createDiyarMessage(transfer, trackingUrl = "") {
  if (isSabihaAirportPickup(transfer)) {
    return createSabihaArrivalMessage(transfer, trackingUrl);
  }
  const passengerName = transfer.passenger_name || "Değerli misafirimiz";
  const istPickup = isIstanbulAirportPickup(transfer);
  const airportDropoff = !isAirportPickup(transfer) && isIstanbulAirportDropoff(transfer);
  const bookingReference = transfer.booking_reference || "-";
  const pickup = transfer.pickup || transfer.pickup_location?.name || "-";
  const dropoff = transfer.dropoff || transfer.dropoff_location?.name || "-";
  const pickupTime = transfer.pickup_time ? new Date(transfer.pickup_time).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" }) : "-";
  const flight = transfer.flight_number || "-";
  const lines = airportDropoff ? [] : [
    istPickup || airportDropoff ? `Hello ${passengerName},` : `Merhaba ${passengerName},`,
    "",
    istPickup || airportDropoff ? `Your SkyTrip Transfer reservation: ${bookingReference}` : `SkyTrip Transfer rezervasyonunuz: ${bookingReference}`,
    istPickup || airportDropoff ? `Voucher / booking number: ${bookingReference}` : `Voucher / rezervasyon no: ${bookingReference}`,
    istPickup || airportDropoff ? `Pickup date and time: ${pickupTime}` : `Alış tarihi ve saati: ${pickupTime}`,
    istPickup || airportDropoff ? `Pickup: ${pickup}` : `Alış noktası: ${pickup}`,
    istPickup || airportDropoff ? `Drop-off: ${dropoff}` : `Varış noktası: ${dropoff}`,
    istPickup || airportDropoff ? `Flight number: ${flight}` : `Uçuş numarası: ${flight}`,
  ];

  if (istPickup) {
    lines.push(
      "",
      "We are your provider company in Turkey. Your transfer reservation is confirmed by us.",
      "",
      "*Meeting Point*",
      transfer.meet_point || "Our greeter team is at gate 13. After collecting your luggage, please go to gate 13. Once outside, our meeting point is on your right. F84 is written on our board. Please go there and confirm your name.",
      "",
      "*Waiting Time*",
      "Every passenger has 75 minutes of waiting time. After your flight lands, you need to show up within 75 minutes.",
      "",
      "*Passenger Name*",
      "Please provide us with all passenger names. We need to enter them into the police system (UEDTS) for your safety. This is a legal obligation in Turkey.",
      "",
      "*Amendment*",
      "If you want to make an amendment, you need to contact the reservation website or travel agent. We cannot change your reservation.",
      "",
      "*Delay*",
      "If your flight is delayed, do not worry. We will wait for you until your flight lands.",
      "",
      "If you have any problem or question, you can text or call us. We will help you.",
      "",
      "*Transfer Details; Please Check*",
      `DATE: ${formatVoucherDate(transfer.pickup_time)}`,
      `HOUR: ${formatVoucherTime(transfer.pickup_time)}`,
      `FLIGHT CODE: ${flight}`,
      `REZ NO: ${bookingReference}`,
    );
  } else if (airportDropoff) {
    lines.push(
      "Dear Valued Guest,",
      "",
      transfer.meet_point
        ? `Welcome! Your scheduled departure transfer in Turkey is confirmed. Meeting point: ${transfer.meet_point}. We request your readiness within 15 minutes of our vehicle's arrival.`
        : "Welcome! Your scheduled departure transfer in Turkey is confirmed. The meeting point is at the hotel's front, and we request your readiness within 15 minutes of our vehicle's arrival.",
      "",
      "Contact us promptly for any discrepancies or further information. Your comfort and convenience are our utmost priorities.",
      "",
      "Please review your transfer details:",
      `DATE: ${formatVoucherDate(transfer.pickup_time)}`,
      `NAME: ${passengerName}`,
      `HOUR: ${formatVoucherTime(transfer.pickup_time)}`,
      `PICK-UP: ${pickup}`,
      `DROP-OFF: ${dropoff}`,
      `REZ NO: ${bookingReference}`,
      "",
      "Contact us promptly for any discrepancies or further information. Your comfort and convenience are our utmost priorities.",
      "",
      "Thank you for choosing us, and we look forward to providing your journey.",
    );
  } else {
    const meetingPoint = transfer.meet_point || transfer.pickup_point?.name || "Please ask our operations team to confirm your pickup meeting point.";
    lines.push("", "Meeting Instructions:", meetingPoint, `Transfer date: ${formatVoucherDate(transfer.pickup_time)}`, `Pickup time: ${formatVoucherTime(transfer.pickup_time)}`, `Booking reference: ${bookingReference}`);
  }

  if (trackingUrl) {
    lines.push("", istPickup || airportDropoff ? "Track your vehicle live:" : "Aracınızı canlı takip edin:", trackingUrl);
  } else {
    lines.push("", istPickup || airportDropoff ? "Our operations team is monitoring your transfer." : "Operasyon ekibimiz transferinizi takip etmektedir.");
  }

  return lines.join("\n");
}

function airportText(transfer, side) {
  const address = transfer[side];
  return String(address || transfer[`${side}_location`]?.name || "").toLowerCase();
}

function airportCode(transfer, side) {
  // Reservation addresses take precedence over legacy master-location labels.
  if (transfer[side]) return "";
  const location = transfer[`${side}_location`];
  return String(location?.airport?.iata_code || location?.code || "").toUpperCase();
}

function isIstanbulAirportPickup(transfer) {
  const pickup = airportText(transfer, "pickup");
  if (isSabihaAirportPickup(transfer)) return false;
  return airportCode(transfer, "pickup") === "IST" || /\bIST\b/i.test(pickup) || pickup.includes("istanbul airport") || pickup.includes("istanbul havalimanı") || pickup.includes("istanbul havalimani");
}

function isAirportPickup(transfer) {
  const pickup = airportText(transfer, "pickup");
  return isIstanbulAirportPickup(transfer) || isSabihaAirportPickup(transfer) || pickup.includes("airport") || pickup.includes("havaliman");
}

function isSabihaAirportPickup(transfer) {
  const pickup = airportText(transfer, "pickup");
  return airportCode(transfer, "pickup") === "SAW" || /\bSAW\b/i.test(pickup) || pickup.includes("sabiha gökçen") || pickup.includes("sabiha gokcen");
}

function createSabihaArrivalMessage(transfer, trackingUrl) {
  const date = transfer.pickup_time ? new Date(transfer.pickup_time) : null;
  const dateLabel = date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" })
    : "-";
  const lines = [
    "🚘 *SKYTRIP TRANSFER | BOOKING CONFIRMATION*",
    "",
    `Dear ${transfer.passenger_name || "Guest"},`,
    "",
    "Welcome to Istanbul! 🇹🇷",
    "",
    "We are your official local transfer provider in Türkiye.",
    "",
    "✅ *Your airport transfer reservation has been confirmed.*",
    "",
    "We look forward to welcoming you and ensuring a safe, comfortable, and smooth journey.",
    "",
    "📍 *SABIHA GÖKÇEN AIRPORT (SAW) MEETING POINT*",
    "",
    "After collecting your luggage, please proceed to the terminal exit.",
    "",
    "Once outside, follow these instructions:",
    "",
    ...(transfer.meet_point ? [transfer.meet_point] : [
      "📌 Find *Column No. 9* outside the arrivals terminal.",
      "",
      "📌 Look for our meeting point sign marked *F84*.",
      "",
      "📌 Please approach our welcome desk and confirm your name with our greeting team.",
    ]),
    "",
    "🤝 Our professional airport greeting team will assist you and coordinate your vehicle.",
    "",
    "⏰ *FREE WAITING TIME*",
    "",
    "Your reservation includes *75 minutes of complimentary waiting time*, starting from your flight's actual landing time.",
    "",
    "Please make sure to reach our meeting point within this period.",
    "",
    "✈️ *FLIGHT DELAYS*",
    "",
    "No need to worry if your flight is delayed!",
    "",
    "We monitor flight arrival information and will adjust your pickup arrangements according to your updated landing time.",
    "",
    "👥 *PASSENGER INFORMATION – REQUIRED*",
    "",
    "In accordance with Turkish transportation regulations (U-ETDS), we kindly ask you to provide the *full names of all passengers* travelling with you.",
    "",
    "This information is required for mandatory passenger registration.",
    "",
    "📝 *BOOKING CHANGES*",
    "",
    "If you need to change your pickup date, time, destination, or any other reservation details, please contact the booking platform or travel agency where you made your reservation.",
    "",
    "Our local operations team cannot directly modify reservations made through third-party platforms.",
    "",
    "📋 *YOUR TRANSFER DETAILS*",
    "",
    `📅 *Date:* ${dateLabel}`,
    "",
    `🕛 *Time:* ${formatVoucherTime(transfer.pickup_time)}`,
    "",
    `✈️ *Flight Number:* ${transfer.flight_number || "-"}`,
    "",
    `🔖 *Booking Reference:* ${transfer.booking_reference || "-"}`,
    "",
    `📍 *Pickup:* ${transfer.pickup || transfer.pickup_location?.name || "-"}`,
    "",
    `🏁 *Drop-off:* ${transfer.dropoff || transfer.dropoff_location?.name || "-"}`,
    "",
    "Please check your reservation details and let us know if you notice any incorrect information.",
    "",
    "💬 *NEED ASSISTANCE?*",
    "",
    "If you have difficulty finding our meeting point, cannot locate our greeting team, or need any assistance, please contact us immediately through this WhatsApp conversation.",
    "",
    "Our operations team is here to help you.",
    "",
    ...(trackingUrl ? ["Track your vehicle live:", trackingUrl, ""] : []),
    "✨ Thank you for choosing *Skytrip Transfer*.",
    "",
    "We wish you a pleasant flight and look forward to welcoming you to Istanbul!",
    "",
    "*Skytrip Transfer*",
    "_Airport Transfer & Ground Transportation Services_",
    "🇹🇷 Istanbul, Türkiye",
  ];
  return lines.join("\n");
}

function isIstanbulAirportDropoff(transfer) {
  const dropoff = airportText(transfer, "dropoff");
  return ["IST", "SAW"].includes(airportCode(transfer, "dropoff")) || /\b(IST|SAW)\b/i.test(dropoff) || dropoff.includes("istanbul airport") || dropoff.includes("istanbul havalimanı") || dropoff.includes("istanbul havalimani") || dropoff.includes("new airport") || dropoff.includes("sabiha gökçen") || dropoff.includes("sabiha gokcen");
}

function formatVoucherDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Istanbul" });
}

function formatVoucherTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });
}
