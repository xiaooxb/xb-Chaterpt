export async function health() {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function post(path, payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 100000);
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify(payload)
    });
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw Object.assign(new Error(data.error || `Permintaan gagal (${res.status})`), { status: res.status });
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export const generate = ({ message, module, tool }) => post('/api/ai/chat', { message, module, tool });
export const generateImage = ({ message, tool }) => post('/api/ai/design', { message, module: 'creative', tool });
export const adminLogin = (token) => post('/api/auth/admin', { token });
