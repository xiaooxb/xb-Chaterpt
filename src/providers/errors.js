// Ambil hanya KODE status dari body error provider (mis. API_KEY_INVALID), bukan pesan bebasnya.
export async function providerError(res) {
  let code = "";
  try {
    const data = JSON.parse(await res.text());
    const err = data?.error || {};
    const details = Array.isArray(err.details) ? err.details : [];
    const reason = details.map((d) => d?.reason).find((r) => typeof r === "string") || "";
    const safe = (v) => (typeof v === "string" && /^[A-Za-z][A-Za-z0-9_]{2,40}$/.test(v) ? v : "");
    code = safe(reason) || safe(err.status) || safe(err.code) || safe(err.type);
    if (/location is not supported/i.test(String(err.message || ""))) code = "LOCATION_UNSUPPORTED";
  } catch {
    // body bukan JSON: cukup kode HTTP
  }
  return Object.assign(new Error(`HTTP ${res.status}`), { code });
}
