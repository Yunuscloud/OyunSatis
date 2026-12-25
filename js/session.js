// MasaOyun — Cafe Table Expiring QR Session Prototype
// Demonstrates how QR-scanned cafe links stay active for a limited table window
// and lock out later reuse outside the cafe.

const SESSION_KEY = 'masaoyun_table_session_v1';
const DEFAULT_DURATION_MS = 2 * 60 * 60 * 1000; // 2 saat

export function getOrCreateTableSession() {
  const params = new URLSearchParams(window.location.search);
  const urlTable = params.get('masa');
  const urlExpired = params.get('expired') === '1';

  if (urlExpired) {
    const expiredSession = {
      cafeName: 'Güneşli Kafe',
      tableCode: urlTable || 'Masa 04',
      token: 'EXPIRED-LINK',
      expiresAt: Date.now() - 60000,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(expiredSession));
    return expiredSession;
  }

  let stored = null;
  try {
    stored = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch (_) {}

  if (stored && stored.expiresAt && !urlTable) {
    return stored;
  }

  const fresh = createFreshSession(urlTable || 'Masa 04');
  return fresh;
}

export function createFreshSession(tableCode = 'Masa 04') {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const session = {
    cafeName: 'Güneşli Kafe',
    tableCode,
    token: `QR-${tableCode.replace(/\s+/g, '')}-${rand}`,
    expiresAt: Date.now() + DEFAULT_DURATION_MS,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function expireCurrentSession() {
  const current = getOrCreateTableSession();
  current.expiresAt = Date.now() - 1000;
  localStorage.setItem(SESSION_KEY, JSON.stringify(current));
  return current;
}

export function getRemainingMinutes(session) {
  const diff = (session.expiresAt || 0) - Date.now();
  return Math.max(0, Math.ceil(diff / 60000));
}

export function isSessionActive(session) {
  return (session.expiresAt || 0) > Date.now();
}
