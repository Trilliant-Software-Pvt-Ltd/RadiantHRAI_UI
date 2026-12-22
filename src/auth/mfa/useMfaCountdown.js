import { useEffect, useState } from "react";

export default function useMfaCountdown(challenge) {
  const parsedInitialSeconds =
    challenge?.expiresInSeconds !== null &&
    challenge?.expiresInSeconds !== undefined &&
    challenge?.expiresInSeconds !== ""
      ? Number(challenge.expiresInSeconds)
      : null;
  const initialSeconds = Number.isFinite(parsedInitialSeconds)
    ? Math.max(0, parsedInitialSeconds)
    : null;
  const expiresAt = challenge?.expiresAt || null;

  const [seconds, setSeconds] = useState(initialSeconds);
  const [hasExpiryInformation, setHasExpiryInformation] = useState(
    initialSeconds !== null || !!expiresAt,
  );

  useEffect(() => {
    let timer = null;
    setHasExpiryInformation(initialSeconds !== null || !!expiresAt);
    if (expiresAt) {
      const update = () => {
        const ms = new Date(expiresAt).getTime() - Date.now();
        setSeconds(Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 1000)) : 0);
      };
      update();
      timer = window.setInterval(update, 1000);
    } else if (initialSeconds !== null) {
      setSeconds(initialSeconds);
      timer = window.setInterval(() => {
        setSeconds((current) => Math.max(0, current - 1));
      }, 1000);
    } else {
      setSeconds(null);
    }
    return () => {
      if (timer) window.clearInterval(timer);
    };
  }, [expiresAt, initialSeconds]);

  const minutes = hasExpiryInformation && seconds !== null
    ? Math.floor(seconds / 60)
    : 0;
  const remainingSeconds = hasExpiryInformation && seconds !== null
    ? seconds % 60
    : 0;

  return {
    seconds,
    expired: hasExpiryInformation ? seconds === 0 : false,
    hasExpiryInformation,
    label: hasExpiryInformation
      ? `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`
      : "unavailable",
  };
}
