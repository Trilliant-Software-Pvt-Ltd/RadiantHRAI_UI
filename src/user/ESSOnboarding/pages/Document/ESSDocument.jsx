import React, { useRef, useState } from "react";
import {
  FiArrowLeft,
  FiFileText,
  FiCreditCard,
  FiAward,
  FiBriefcase,
  FiCheckCircle,
  FiClock,
  FiEye,
  FiDownload,
  FiUploadCloud,
  FiX,
  FiShield,
  FiUser,
  FiRefreshCw,
} from "react-icons/fi";
import "./ESSDocument.css";

const initialDocuments = [
  {
    id: 1,
    name: "Aadhaar Card",
    status: "Verified",
    category: "Identity Proof",
    fileName: "aadhaar-card.pdf",
    icon: FiCreditCard,
    file: null,
    fileUrl: null,
  },
  {
    id: 2,
    name: "PAN Card",
    status: "Verified",
    category: "Identity Proof",
    fileName: "pan-card.pdf",
    icon: FiCreditCard,
    file: null,
    fileUrl: null,
  },
  {
    id: 3,
    name: "Educational Certificates",
    status: "Pending",
    category: "Education Proof",
    fileName: "educational-certificates.pdf",
    icon: FiAward,
    file: null,
    fileUrl: null,
  },
  {
    id: 4,
    name: "Experience Letter",
    status: "Verified",
    category: "Employment Proof",
    fileName: "experience-letter.pdf",
    icon: FiBriefcase,
    file: null,
    fileUrl: null,
  },
  {
    id: 5,
    name: "Offer Letter",
    status: "Verified",
    category: "Employment Document",
    fileName: "offer-letter.pdf",
    icon: FiFileText,
    file: null,
    fileUrl: null,
  },
];

const ACCEPTED_TYPES = ".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx";
const formatFileSize = (bytes) => {
  if (!bytes) return "";
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.ceil(bytes / 1024)} KB`;
};

function ESSDocument({ employee, onBackToList }) {
  const [activeTab, setActiveTab] = useState("documents");
  const [documents, setDocuments] = useState(initialDocuments);
  const [selectedDocument, setSelectedDocument] = useState(initialDocuments[2]);
  const [showFullPreview, setShowFullPreview] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const fileInputRef = useRef(null);
  const uploadTargetRef = useRef(null);

  const employeeName = employee?.name || "Mr.Krishna";
  const employeeId = employee?.empId || "TS012";
  const employeeDesignation =
    employee?.designation || "Software developer - UI/UX";
  const verifiedCount = documents.filter((d) => d.status === "Verified").length;
  const pendingCount = documents.filter((d) => d.status === "Pending").length;

  const showFeedback = (type, message) => setFeedback({ type, message });

  const openUploadPicker = (document) => {
    uploadTargetRef.current = document.id;
    setFeedback({ type: "", message: "" });
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const targetId = uploadTargetRef.current;
    const extension = `.${file.name.split(".").pop().toLowerCase()}`;
    if (!ACCEPTED_TYPES.split(",").includes(extension)) {
      showFeedback(
        "error",
        "Unsupported file type. Upload PDF, JPG, PNG, Word or Excel files.",
      );
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showFeedback("error", "File size must be 10 MB or less.");
      return;
    }

    const updated = documents.map((doc) => {
      if (doc.id !== targetId) return doc;
      if (doc.fileUrl) URL.revokeObjectURL(doc.fileUrl);
      return {
        ...doc,
        file,
        fileUrl: URL.createObjectURL(file),
        fileName: file.name,
        fileSize: file.size,
        status: "Pending",
        uploadedAt: new Date().toLocaleString(),
      };
    });
    setDocuments(updated);
    setSelectedDocument(updated.find((doc) => doc.id === targetId));
    showFeedback(
      "success",
      `${file.name} uploaded successfully. It is now pending HR review.`,
    );
    event.target.value = "";
  };

  const handleDownload = (document) => {
    if (!document?.fileUrl) {
      showFeedback(
        "error",
        "No uploaded file is available to download. Please upload the actual document first.",
      );
      return;
    }
    const link = window.document.createElement("a");
    link.href = document.fileUrl;
    link.download = document.fileName || "document";
    window.document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleView = () => {
    if (selectedDocument?.fileUrl) {
      window.open(selectedDocument.fileUrl, "_blank", "noopener,noreferrer");
    } else {
      setShowFullPreview(true);
    }
  };

  const statusIcon = (status) =>
    status === "Verified" ? <FiCheckCircle /> : <FiClock />;

  return (
    <div className="hrms-form-container dv-page">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        className="dv-hidden-file-input"
        onChange={handleFileChange}
      />

      <section className="eod-banner dv-document-banner">
        <div className="eod-banner-content">
          <button
            type="button"
            className="eod-back-button"
            onClick={onBackToList}
          >
            <FiArrowLeft /> Back to Dashboard
          </button>
          <h1>Documents</h1>
          <p>Upload and manage your employment documents in one place.</p>
          <div className="eod-employee-info">
            {employee?.avatar ? (
              <img src={employee.avatar} alt={employeeName} />
            ) : (
              <div className="eod-avatar-fallback">
                <FiUser />
              </div>
            )}
            <div>
              <strong>{employeeName}</strong>
              <span>
                {employeeId} · {employeeDesignation}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="dv-main-layout">
        <section className="dv-documents-card">
          <div className="dv-tabs">
            <button
              type="button"
              className={activeTab === "documents" ? "active" : ""}
              onClick={() => setActiveTab("documents")}
            >
              <FiFileText /> My Documents ({documents.length})
            </button>
            <button
              type="button"
              className={activeTab === "history" ? "active" : ""}
              onClick={() => setActiveTab("history")}
            >
              <FiClock /> Document Status
            </button>
          </div>

          {feedback.message && (
            <div className={`dv-upload-feedback ${feedback.type}`}
              role={feedback.type === "error" ? "alert" : "status"}
            >
              {feedback.type === "success" ? <FiCheckCircle /> : <FiX />}
              <span>{feedback.message}</span>
              <button
                type="button"
                onClick={() => setFeedback({ type: "", message: "" })}
                aria-label="Dismiss"
              >
                <FiX />
              </button>
            </div>
          )}

          {activeTab === "documents" ? (
            <div className="dv-table-wrapper">
              <table className="dv-table">
                <thead>
                  <tr>
                    <th>Document</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => {
                    const DocumentIcon = doc.icon;
                    const hasFile = Boolean(doc.fileUrl);
                    return (
                      <tr
                        key={doc.id}
                        className={
                          selectedDocument?.id === doc.id ? "selected" : ""
                        }
                        onClick={() => setSelectedDocument(doc)}
                      >
                        <td>
                          <div className="dv-document-name">
                            <span className="dv-document-icon">
                              <DocumentIcon />
                            </span>
                            <div>
                              <strong>{doc.name}</strong>
                              <small>{doc.fileName}</small>
                            </div>
                          </div>
                        </td>
                        <td>{doc.category}</td>
                        <td>
                          <span
                            className={`dv-status ${doc.status === "Verified" ? "verified" : "pending"}`}
                          >
                            {statusIcon(doc.status)}
                            {doc.status === "Verified"
                              ? "Verified"
                              : "Pending Review"}
                          </span>
                        </td>
                        <td>
                          <div className="dv-action-wrapper">
                            <button
                              type="button"
                              className="dv-upload-button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openUploadPicker(doc);
                              }}
                            >
                              {hasFile ? <FiRefreshCw /> : <FiUploadCloud />}
                              {hasFile ? "Replace" : "Upload"}
                            </button>
                            <button
                              type="button"
                              className="dv-download-button"
                              disabled={!hasFile}
                              title={
                                hasFile
                                  ? "Download document"
                                  : "No uploaded file available"
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDownload(doc);
                              }}
                            >
                              <FiDownload /> Download
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="dv-upload-note">
                <FiShield />
                Accepted formats: PDF, JPG, PNG, DOC, DOCX, XLS and XLSX.
                Maximum file size: 10 MB.
              </div>
            </div>
          ) : (
            <div className="dv-history-content">
              <div className="dv-history-summary">
                <span className="dv-history-summary-icon">
                  <FiCheckCircle />
                </span>
                <div>
                  <strong>{verifiedCount} Documents Verified</strong>
                  <span>{pendingCount} documents are awaiting HR review</span>
                </div>
              </div>
              <div className="dv-history-list">
                {documents.map((doc) => (
                  <div className="dv-history-item" key={doc.id}>
                    <span
                      className={`dv-history-check ${doc.status !== "Verified" ? "is-pending" : ""}`}
                    >
                      {statusIcon(doc.status)}
                    </span>
                    <div>
                      <strong>{doc.name}</strong>
                      <span>
                        {doc.fileName}
                        {doc.fileSize
                          ? ` · ${formatFileSize(doc.fileSize)}`
                          : ""}
                      </span>
                    </div>
                    <span
                      className={`dv-status ${doc.status === "Verified" ? "verified" : "pending"}`}
                    >
                      {doc.status === "Verified"
                        ? "Verified"
                        : "Pending Review"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <aside className="dv-preview-card">
          <h3 className="dv-preview-title">
            <FiFileText /> Document Details
          </h3>
          {selectedDocument ? (
            <>
              <div className="dv-preview-document">
                {selectedDocument.fileUrl &&
                selectedDocument.file?.type?.startsWith("image/") ? (
                  <img
                    className="dv-preview-image"
                    src={selectedDocument.fileUrl}
                    alt={selectedDocument.name}
                  />
                ) : (
                  <div className="dv-preview-paper">
                    <div className="dv-preview-paper-header">
                      <FiShield />
                      <span>MY DOCUMENT</span>
                    </div>
                    <div className="dv-preview-paper-content">
                      <div className="dv-preview-profile">
                        <FiUser />
                      </div>
                      <strong>{employeeName}</strong>
                      <span>{employeeId}</span>
                      <div className="dv-preview-line" />
                      <div className="dv-preview-line short" />
                      <div className="dv-preview-line" />
                      <div className="dv-preview-line medium" />
                    </div>
                    <div className="dv-preview-paper-footer">
                      {selectedDocument.name}
                    </div>
                  </div>
                )}
              </div>
              <div className="dv-preview-details">
                <div className="d-flex flex-column">
                  <strong>{selectedDocument.name}</strong>
                  <span>{selectedDocument.fileName}</span>
                  {selectedDocument.fileSize && (
                    <small>{formatFileSize(selectedDocument.fileSize)}</small>
                  )}
                </div>
                <span
                  className={`dv-status ${selectedDocument.status === "Verified" ? "verified" : "pending"}`}
                >
                  {statusIcon(selectedDocument.status)}
                  {selectedDocument.status === "Verified"
                    ? "Verified"
                    : "Pending"}
                </span>
              </div>
              <div className="dv-preview-actions">
                <button
                  type="button"
                  className="dv-view-full-button"
                  onClick={handleView}
                  disabled={!selectedDocument.fileUrl}
                >
                  <FiEye /> View Document
                </button>
                
                <button
                  type="button"
                  className="dv-download-button dv-download-full"
                  onClick={() => handleDownload(selectedDocument)}
                  disabled={!selectedDocument.fileUrl}
                >
                  <FiDownload /> Download Document
                </button>
              </div>
              <p className="dv-preview-help">
                {selectedDocument.status === "Verified"
                  ? "This document has been verified by HR. Replacing it will send the new file for review."
                  : "After uploading, your document will be marked as Pending Review until HR verifies it."}
              </p>
            </>
          ) : (
            <div className="dv-empty-preview">
              <FiFileText />
              <span>Select a document to view its details</span>
            </div>
          )}
        </aside>
      </div>

      {showFullPreview && selectedDocument && (
        <div
          className="dv-modal-overlay"
          onClick={() => setShowFullPreview(false)}
        >
          <div className="dv-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dv-modal-header">
              <div>
                <h3>{selectedDocument.name}</h3>
                <span>{selectedDocument.fileName}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowFullPreview(false)}
                aria-label="Close"
              >
                <FiX />
              </button>
            </div>
            <div className="dv-modal-body">
              <div className="dv-modal-placeholder">
                <FiFileText />
                <strong>{selectedDocument.name}</strong>
                <span>Upload the actual document to preview it here.</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ESSDocument;
