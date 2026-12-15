
import { useState, useEffect, useRef } from "react";
import {
  FiBell,
  FiMenu,
  FiInfo,
  FiLogOut,
  FiUser,
  FiChevronDown,
  FiLock,
} from "react-icons/fi";

import { useNavigate } from "react-router-dom";

import useAuthStore from "../../../auth/store/authStore";
import { msalInstance } from "../../../auth/msal/msalConfig";
import "./Header.css";

function Header({ setMobileOpen }) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const authMethod = useAuthStore((state) => state.authMethod);

  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const displayName =
    user?.EmployeeName || user?.name || "Admin User";

  // =====================================================
  // EMPLOYEE INFO - OPEN ESS DASHBOARD
  // =====================================================

  const handleEmployeeInfo = () => {
    setProfileOpen(false);

    navigate("/ess-onboarding");
  };

  // =====================================================
  // PROFILE NAME / AVATAR - OPEN ESS DASHBOARD
  // =====================================================

  const handleProfileClick = () => {
    setProfileOpen(false);

    navigate("/ess-onboarding");
  };

  // =====================================================
  // RESET PASSWORD - OPEN SERVICE DETAILS FORM
  // =====================================================

  const handleResetPassword = () => {
  setProfileOpen(false);

  navigate("/ess-onboarding", {
    state: { activeForm: "service-details" },
  });
};

  const handleMfaSettings = () => {
    setProfileOpen(false);
    navigate("/security/mfa");
  };

  // =====================================================
  // LOGOUT
  // =====================================================

  const handleLogout = async () => {
    logout();

    if (authMethod === "microsoft") {
      const accounts = msalInstance.getAllAccounts();
      await msalInstance.logoutRedirect({
        account: accounts[0],
      });
      return;
    }

    navigate("/login", { replace: true });
  };

  // =====================================================
  // CLOSE DROPDOWN WHEN CLICKING OUTSIDE
  // =====================================================

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <header className="hrms-header">

      {/* LEFT SECTION */}

      <div className="header-left">
        <div className="company-brand">
          <div className="company-logo-wrapper">
            <img
              src="/CompanyLogo.png"
              alt="Company Logo"
              className="company-logo"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          </div>
        </div>
      </div>

      {/* RIGHT SECTION */}

      <div className="header-right">

        {/* MOBILE MENU */}

        <button
          type="button"
          className="mobile-header-menu"
          onClick={() => setMobileOpen?.(true)}
          aria-label="Open menu"
          title="Menu"
        >
          <FiMenu size={21} />
        </button>

        {/* EMPLOYEE INFO */}

        <button
          type="button"
          className="header-icon-button"
          onClick={handleEmployeeInfo}
          title="Employee Info"
          aria-label="Employee Info"
        >
          <FiInfo size={20} />
        </button>

        {/* NOTIFICATIONS */}

        <button
          type="button"
          className="header-icon-button"
          title="Notifications"
          aria-label="Notifications"
        >
          <FiBell size={20} />
          <span className="notification-indicator" />
        </button>

        {/* PROFILE DROPDOWN */}

        <div
          className="header-profile-container"
          ref={profileRef}
        >
          <button
            type="button"
            className="header-profile-button"
            onClick={() =>
              setProfileOpen((previous) => !previous)
            }
            aria-label="Open profile menu"
            aria-expanded={profileOpen}
            title={displayName}
          >
            <img
              src="/default-profile.png"
              alt=""
              className="header-profile-photo"
            />

            <FiChevronDown
              className={`profile-chevron ${
                profileOpen ? "profile-chevron-open" : ""
              }`}
              size={15}
            />
          </button>

          {profileOpen && (
            <div className="header-profile-dropdown">

              {/* CLICKABLE PROFILE DETAILS */}

              <button
                type="button"
                className="profile-dropdown-user profile-dropdown-user-button"
                onClick={handleProfileClick}
                title="Open ESS Onboarding"
              >
                <div className="profile-dropdown-avatar">
                  <FiUser size={19} />
                </div>

                <div className="profile-dropdown-details">
                  <span className="profile-dropdown-name">
                    {displayName}
                  </span>

                  <span className="profile-dropdown-role">
                    {user?.role || "User"}
                  </span>
                </div>
              </button>

              <div className="profile-dropdown-divider" />

              {/* MFA SECURITY SETTINGS */}

              <button
                type="button"
                className="profile-dropdown-reset"
                onClick={handleMfaSettings}
              >
                <FiLock size={17} />
                <span>Security & MFA</span>
              </button>

              {/* RESET PASSWORD */}

              <button
                type="button"
                className="profile-dropdown-reset"
                onClick={handleResetPassword}
              >
                <FiLock size={17} />
                <span>Reset Password</span>
              </button>

              {/* LOGOUT */}

              <button
                type="button"
                className="profile-dropdown-logout"
                onClick={handleLogout}
              >
                <FiLogOut size={17} />
                <span>Logout</span>
              </button>

            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
