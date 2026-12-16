export async function generateDemo(message) {
  return {
    provider: "demo",
    mode: "DEMO",
    reply:
      "Backend XB.CHATERPT berhasil menerima pesan. " +
      "AI provider belum diaktifkan.",
    originalMessage: message
  };
}
