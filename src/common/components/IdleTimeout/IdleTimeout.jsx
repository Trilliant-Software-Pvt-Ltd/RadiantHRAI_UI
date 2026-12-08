import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import useAuthStore from "../../../auth/store/authStore";

const IdleTimeout = () => {
  const navigate = useNavigate();

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    if (!isAuthenticated) return;

    let timer;

    const resetTimer = () => {
      clearTimeout(timer);
      // Automatic logout after 10 minutes of inactivity
      timer = setTimeout(
        () => {
          logout();
          navigate("/login", { replace: true });
        },
        10 * 60 * 1000,
      );
    };

    const events = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];

    events.forEach((event) => {
      window.addEventListener(event, resetTimer);
    });

    resetTimer();

    return () => {
      clearTimeout(timer);

      events.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [isAuthenticated, logout, navigate]);

  return null;
};

export default IdleTimeout;
