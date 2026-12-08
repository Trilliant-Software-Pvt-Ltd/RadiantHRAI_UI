import React, { useMemo, useState } from "react";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
  FiCheckCircle,
  FiCode,
  FiLock,
  FiMail,
  FiShield,
  FiUsers,
} from "react-icons/fi";
import FormButton from "../../../../common/components/Form/FormButton";
import "./ITProvisioning.css";

const STEPS = [
  "Asset Allocation",
  "System Access",
  "Security Setup",
  "Confirmation",
];

const ASSETS = [
  {
    id: "laptop",
    name: "Laptop",
    detail: "MacBook Air",
    image: "/images/it-provisioning/laptop.png",
  },
  {
    id: "mouse",
    name: "Mouse",
    detail: "Logitech",
    image: "/images/it-provisioning/mouse.png",
  },
  {
    id: "headset",
    name: "Headset",
    detail: "Jabra",
    image: "/images/it-provisioning/headphones.png",
  },
  {
    id: "bag",
    name: "Bag",
    detail: "Corporate",
    image: "/images/it-provisioning/briefcase.png",
  },
];

const SYSTEMS = [
  { id: "email", label: "Email Account", icon: FiMail },
  { id: "development", label: "Development Tools", icon: FiCode },
  { id: "collaboration", label: "Collaboration Tools", icon: FiUsers },
];

const INITIAL_ASSETS = ["laptop", "mouse", "headset", "bag"];
const INITIAL_SYSTEMS = ["email", "development", "collaboration"];

const ITProvisioning = ({
  onBack,
  onBackToList,
  onComplete,
  employee,
}) => {
  const [activeStep, setActiveStep] = useState(0);
  const [selectedAssets, setSelectedAssets] = useState(INITIAL_ASSETS);
  const [selectedSystems, setSelectedSystems] = useState(INITIAL_SYSTEMS);
  const [security, setSecurity] = useState({
    passwordSetup: true,
    mfa: true,
    deviceEncryption: true,
  });

  const summary = useMemo(() => {
    return [
      { label: "Assets Assigned", done: selectedAssets.length > 0 },
      { label: "Access Granted", done: selectedSystems.length > 0 },
      {
        label: "Setup in Progress",
        done: activeStep < 3 || Object.values(security).some(Boolean),
      },
    ];
  }, [selectedAssets, selectedSystems, activeStep, security]);

  const toggleAsset = (assetId) => {
    setSelectedAssets((current) =>
      current.includes(assetId)
        ? current.filter((id) => id !== assetId)
        : [...current, assetId]
    );
  };

  const toggleSystem = (systemId) => {
    setSelectedSystems((current) =>
      current.includes(systemId)
        ? current.filter((id) => id !== systemId)
        : [...current, systemId]
    );
  };

  const toggleSecurity = (field) => {
    setSecurity((current) => ({ ...current, [field]: !current[field] }));
  };

  const handleNext = () => {
    if (activeStep < STEPS.length - 1) {
      setActiveStep((step) => step + 1);
      return;
    }

    onComplete?.({
      employee,
      assets: selectedAssets,
      systems: selectedSystems,
      security,
    });
  };

  const handleBack = () => {
    if (activeStep > 0) {
      setActiveStep((step) => step - 1);
      return;
    }
    onBack?.();
  };

  return (
    <div className="it-provisioning-page">
      <header className="it-provisioning-header">
        <div className="it-provisioning-header-title">
          <h1>IT Provisioning</h1>
          <p>Allocate assets and system access</p>
        </div>

        <div className="it-provisioning-header-actions">
          
          <FormButton
            type="button"
            variant="secondary"
            onClick={onBackToList || onBack}
          >
            <FiArrowLeft />
            Back
          </FormButton>
        </div>
      </header>

      <div className="it-provisioning-workspace">
        <aside className="it-provisioning-step-panel" aria-label="Provisioning steps">
          <div className="it-provisioning-step-list">
            {STEPS.map((step, index) => {
              const completed = index < activeStep;
              const active = index === activeStep;

              return (
                <button
                  type="button"
                  key={step}
                  className={`it-provisioning-step ${active ? "active" : ""} ${
                    completed ? "completed" : ""
                  }`}
                  onClick={() => setActiveStep(index)}
                  aria-current={active ? "step" : undefined}
                >
                  <span className="it-provisioning-step-number">
                    {completed ? <FiCheck /> : index + 1}
                  </span>
                  <span>{step}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <main className="it-provisioning-main">
          {activeStep === 0 && (
            <section className="it-provisioning-content-card">
              <h2>Asset Allocation</h2>
              <div className="it-provisioning-assets">
                {ASSETS.map(({ id, name, detail, image }) => {
                  const selected = selectedAssets.includes(id);
                  return (
                    <button
                      type="button"
                      key={id}
                      className={`it-asset-card ${selected ? "selected" : ""}`}
                      onClick={() => toggleAsset(id)}
                      aria-pressed={selected}
                    >
                      <span className="it-asset-icon">
                        <img src={image} alt={`${name} illustration`} />
                      </span>
                      <span className="it-asset-name">{name}</span>
                      <span className="it-asset-detail">{detail}</span>
                      {selected && (
                        <span className="it-asset-selected-mark">
                          <FiCheck />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="it-provisioning-section-divider" />

              <div className="it-system-access-heading">
                <h2>System Access</h2>
                <span>Select the tools required for this employee</span>
              </div>
              <div className="it-system-access-list">
                {SYSTEMS.map(({ id, label, icon: Icon }) => {
                  const selected = selectedSystems.includes(id);
                  return (
                    <button
                      type="button"
                      key={id}
                      className={`it-system-access-item ${selected ? "selected" : ""}`}
                      onClick={() => toggleSystem(id)}
                      aria-pressed={selected}
                    >
                      <span className="it-system-check">
                        {selected ? <FiCheck /> : null}
                      </span>
                      <Icon className="it-system-item-icon" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {activeStep === 1 && (
            <section className="it-provisioning-content-card it-provisioning-secondary-step">
              <h2>System Access</h2>
              <p className="it-step-description">
                Choose the applications and tools this employee can access.
              </p>
              <div className="it-system-access-list it-system-access-list-large">
                {SYSTEMS.map(({ id, label, icon: Icon }) => {
                  const selected = selectedSystems.includes(id);
                  return (
                    <button
                      type="button"
                      key={id}
                      className={`it-system-access-item ${selected ? "selected" : ""}`}
                      onClick={() => toggleSystem(id)}
                      aria-pressed={selected}
                    >
                      <span className="it-system-check">
                        {selected ? <FiCheck /> : null}
                      </span>
                      <Icon className="it-system-item-icon" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="it-step-note">
                <FiInfoIcon />
                Access can be updated later by an authorized administrator.
              </div>
            </section>
          )}

          {activeStep === 2 && (
            <section className="it-provisioning-content-card it-provisioning-secondary-step">
              <h2>Security Setup</h2>
              <p className="it-step-description">
                Configure the recommended security requirements for the employee.
              </p>
              <div className="it-security-options">
                {[
                  ["passwordSetup", "Initial password setup", "Require a secure password at first sign-in."],
                  ["mfa", "Multi-factor authentication", "Add an extra verification step during sign-in."],
                  ["deviceEncryption", "Device encryption", "Keep company data protected on assigned devices."],
                ].map(([key, label, description]) => (
                  <label className="it-security-option" key={key}>
                    <input
                      type="checkbox"
                      checked={security[key]}
                      onChange={() => toggleSecurity(key)}
                    />
                    <span className="it-security-option-copy">
                      <strong>{label}</strong>
                      <small>{description}</small>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          )}

          {activeStep === 3 && (
            <section className="it-provisioning-content-card it-provisioning-secondary-step">
              <div className="it-confirmation-icon">
                <FiCheckCircle />
              </div>
              <h2 className="it-confirmation-title">Review Provisioning Details</h2>
              <p className="it-step-description">
                Check the selected assets, access permissions and security settings before completing setup.
              </p>
              <div className="it-confirmation-grid">
                <div>
                  <h3>Assigned Assets</h3>
                  <p>{ASSETS.filter((item) => selectedAssets.includes(item.id)).map((item) => item.name).join(", ") || "None selected"}</p>
                </div>
                <div>
                  <h3>System Access</h3>
                  <p>{SYSTEMS.filter((item) => selectedSystems.includes(item.id)).map((item) => item.label).join(", ") || "None selected"}</p>
                </div>
                <div>
                  <h3>Security Settings</h3>
                  <p>{Object.values(security).filter(Boolean).length} of 3 enabled</p>
                </div>
              </div>
            </section>
          )}
        </main>

        <aside className="it-provisioning-summary">
          <h2>Access Summary</h2>
          <div className="it-summary-list">
            {summary.map((item) => (
              <div className="it-summary-row" key={item.label}>
                <span className={`it-summary-check ${item.done ? "done" : ""}`}>
                  {item.done ? <FiCheck /> : null}
                </span>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
          <div className="it-summary-footnote">
            <FiLock />
            <span>Provisioning details are managed securely.</span>
          </div>
        </aside>
      </div>

      <footer className="hrms-form-section-footer">
        <div className="it-provisioning-footer-right">
          <span className="it-step-count">Step {activeStep + 1} of {STEPS.length}</span>
          <FormButton type="button" variant="primary" onClick={handleNext}>
            <span>{activeStep === 3 ? "Complete" : "Next"}</span>
          </FormButton>
        </div>
      </footer>
    </div>
  );
};

// Small inline icon component keeps the optional note self-contained.
const FiInfoIcon = () => <FiLock aria-hidden="true" />;

export default ITProvisioning;
