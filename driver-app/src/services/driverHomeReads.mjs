// Independently sequence assigned-transfer and dashboard reads. A slow older
// poll must never replace the list from a newer refresh or local status update.
export function createDriverHomeReads({
  getTransfers, getDashboard, onTransfers, onDashboard, onError, onLoading,
  sleep = ms => new Promise(resolve => setTimeout(resolve, ms)),
}) {
  let transferSequence = 0;
  let dashboardSequence = 0;
  let lifecycle = 0;

  async function load(showLoading = false) {
    const transferRequest = ++transferSequence;
    const dashboardRequest = ++dashboardSequence;
    if (showLoading) onLoading(true);
    onError("");
    // Metrics are optional for displaying and opening assigned work.
    void Promise.resolve().then(getDashboard).then(data => {
      if (dashboardRequest === dashboardSequence) onDashboard(data);
    }).catch(() => { /* Keep previous metrics until the next successful read. */ });

    try {
      const items = await getTransfers();
      if (transferRequest !== transferSequence) return null;
      const normalized = Array.isArray(items) ? items : [];
      onTransfers(normalized);
      return normalized;
    } catch (error) {
      if (transferRequest === transferSequence) onError(error);
      return null;
    } finally {
      if (transferRequest === transferSequence) onLoading(false);
    }
  }

  async function refreshAccepted(id) {
    const generation = lifecycle;
    // Acceptance itself has already succeeded. Never repeat the POST.
    for (const delay of [0, 500, 1200]) {
      if (delay) await sleep(delay);
      if (generation !== lifecycle) return null;
      const items = await load(delay === 0);
      if (generation !== lifecycle) return null;
      if (items?.some(item => Number(item.id) === id)) return true;
    }
    return false;
  }

  function invalidateTransfers() {
    transferSequence++;
    onLoading(false);
  }

  function cancel() {
    lifecycle++;
    transferSequence++;
    dashboardSequence++;
  }

  return { load, refreshAccepted, invalidateTransfers, cancel };
}
