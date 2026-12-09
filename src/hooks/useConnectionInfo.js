import { useEffect, useState } from 'react';

function readConnection() {
  const connection =
    navigator.connection ||
    navigator.mozConnection ||
    navigator.webkitConnection;

  return {
    effectiveType: connection?.effectiveType || null,
    downlink: Number.isFinite(connection?.downlink) ? connection.downlink : null,
    rtt: Number.isFinite(connection?.rtt) ? connection.rtt : null,
    saveData: Boolean(connection?.saveData),
    online: navigator.onLine,
    supported: Boolean(connection),
  };
}

export function useConnectionInfo() {
  const [info, setInfo] = useState(readConnection);

  useEffect(() => {
    const connection =
      navigator.connection ||
      navigator.mozConnection ||
      navigator.webkitConnection;
    const update = () => setInfo(readConnection());
    const updateOnline = () => setInfo((current) => ({ ...current, online: navigator.onLine }));

    connection?.addEventListener('change', update);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      connection?.removeEventListener('change', update);
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  return info;
}
