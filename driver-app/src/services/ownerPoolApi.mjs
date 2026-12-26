// Shared Android/iOS transport. Authorization is server-side, never inferred
// from the driver's company, vehicle count or local storage.
const ROOT = "/driver/owner-pool";
const positiveId = (value) => Number.isSafeInteger(value) && value > 0;
export function canProbeOwnerPool(user, enabled) {
  return enabled === true && user?.role === "driver" && positiveId(Number(user?.supplier_id || 0));
}
export function normalizeOwnerContext(result) {
  const linked = result?.linked === true;
  return { linked, canView: linked && result?.can_view_pool === true };
}
export function normalizePoolJob(row) {
  if (!positiveId(row?.id) || typeof row.pickup !== "string" || typeof row.dropoff !== "string" ||
      typeof row.pickup_time !== "string" || !Number.isFinite(Date.parse(row.pickup_time)) ||
      typeof row.supplier_amount !== "string" || !/^\d{1,12}(\.\d{1,2})?$/.test(row.supplier_amount) ||
      typeof row.currency !== "string" || !/^[A-Z]{3}$/.test(row.currency)) return null;
  // Intentionally do not retain passenger names, phone, contact details,
  // booking token, customer gross price or any unrecognised fields.
  return { id: row.id, pickup: row.pickup, dropoff: row.dropoff, pickupTime: row.pickup_time,
    supplierAmount: row.supplier_amount, currency: row.currency, vehicleType: String(row.vehicle_type || ""),
    passengers: Number.isInteger(row.passengers) && row.passengers >= 0 ? row.passengers : null,
    luggageCount: Number.isInteger(row.luggage_count) && row.luggage_count >= 0 ? row.luggage_count : null };
}
export function createOwnerPoolApi(client) {
  return {
    async context() {
      const response = await client.get(ROOT + "/context");
      return normalizeOwnerContext(response?.data?.data);
    },
    async jobs() {
      const response = await client.get(ROOT + "/jobs");
      if (!Array.isArray(response?.data?.data)) throw new Error("Invalid job pool response");
      return response.data.data.map(normalizePoolJob).filter(Boolean);
    },
    async accept(jobId) {
      if (!positiveId(jobId)) throw new Error("Invalid job ID");
      const response = await client.post(ROOT + "/jobs/" + jobId + "/accept", { confirm: true });
      const result = response?.data?.data;
      if (result?.id !== jobId || result?.assigned_to_self !== true) {
        throw new Error("Assignment could not be verified");
      }
      return result.id;
    },
    async reject(jobId, reason) {
      if (!positiveId(jobId) || typeof reason !== "string" || reason.trim().length < 3 || reason.trim().length > 500) {
        throw new Error("Rejection requires a reason (3–500 characters)");
      }
      const response = await client.post(ROOT + "/jobs/" + jobId + "/reject", { reason: reason.trim() });
      if (response?.data?.data?.id !== jobId || response?.data?.data?.rejected !== true) {
        throw new Error("Rejection could not be verified");
      }
    },
  };
}
export function isPoolConflict(error) {
  return error?.response?.status === 409;
}
export function isPoolUnavailable(error) {
  return [403, 404].includes(error?.response?.status);
}
// Do not change or retry a status action after a 409. The authoritative
// GET can identify the actual latest status without creating an extra event.
export async function reconcileStatusConflict(error, transferId, getAssignedTransfers) {
  if (!isPoolConflict(error) || error?.response?.data?.code === "arrival_warning") return null;
  const current = await getAssignedTransfers();
  if (!Array.isArray(current)) return null;
  const found = current.find(row => Number(row.id) === Number(transferId));
  return found && typeof found.status === "string" ? found : null;
}
