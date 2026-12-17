// Mode demo: BUKAN jawaban AI. Selalu diberi label jelas.
export function demoReply(message, reason) {
  const why = reason === "providers_failed"
    ? "Semua provider AI yang aktif gagal merespons."
    : "Belum ada API key provider AI yang dikonfigurasi di server.";
  const echo = message.length > 160 ? message.slice(0, 160) + "…" : message;
  return `[MODE DEMO – ini bukan jawaban AI]\n${why}\n\nPesan diterima: "${echo}"`;
}
