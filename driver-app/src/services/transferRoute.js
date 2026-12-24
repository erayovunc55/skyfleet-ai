function text(value) {
  return String(value ?? "").trim();
}

export function getRouteAddress(transfer, type, fallback = "Belirtilmedi") {
  const location = transfer?.[`${type}_location`];

  return text(transfer?.[type])
    || text(location?.name)
    || text(location?.code)
    || fallback;
}

function coordinates(lat, lng) {
  if (lat == null || lng == null || text(lat) === "" || text(lng) === "") {
    return "";
  }

  const latitude = Number(lat);
  const longitude = Number(lng);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180 ||
    (latitude === 0 && longitude === 0)
  ) {
    return "";
  }

  return `${latitude},${longitude}`;
}

export function getRouteDestination(transfer, type) {
  if (!transfer || !["pickup", "dropoff"].includes(type)) {
    return "";
  }

  // Priority 1: Original reservation address.
  const originalAddress = text(transfer[type]);

  if (originalAddress) {
    return originalAddress;
  }

  // Priority 2: Named location.
  const location = transfer[`${type}_location`];
  const locationName = text(location?.name);

  if (locationName) {
    return locationName;
  }

  // Priority 3: GPS coordinates when no address exists.
  return coordinates(
    transfer[`${type}_lat`],
    transfer[`${type}_lng`]
  ) || coordinates(
    location?.latitude,
    location?.longitude
  ) || "";
}
