// Keep all deletion request payload construction in one place; never include a
// driver ID or supplier ID in the authenticated request.
export async function submitAccountDeletion(client, {
  applicant = false, applicationId, email, password, confirmed,
}) {
  if (confirmed !== true || typeof password !== "string" || !password) {
    throw new Error("Deletion requires explicit confirmation and password");
  }

  const payload = { password, confirm: true };
  if (applicant) {
    payload.application_id = applicationId;
    payload.email = email;
  }
  const { data: result } = await client.post(
    applicant ? "/public/driver-application-account-deletion" : "/driver/account-deletion",
    payload,
  );

  if (result?.status !== "pending" ||
      typeof result.reference !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(result.reference)) {
    throw new Error("Invalid deletion response");
  }
  return result.reference;
}
