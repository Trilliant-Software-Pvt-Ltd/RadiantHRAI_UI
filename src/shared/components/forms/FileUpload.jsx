import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@iconify/react';
import fileIcon from '@iconify-icons/lucide/file';
import upload from '@iconify-icons/lucide/upload';
import './file-upload.css';

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FilePreview({ file, alt = '' }) {
  const imageRef = useRef(null);
  const [imageInfo, setImageInfo] = useState(null);
  const isImage = file.type.startsWith('image/');
  const currentInfo = imageInfo?.file === file ? imageInfo : null;

  useEffect(() => {
    if (!isImage || !imageRef.current) return undefined;
    const url = URL.createObjectURL(file);
    imageRef.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file, isImage]);

  return (
    <>
      <span className="file-upload__preview">
        {isImage && !currentInfo?.failed ? (
          <img
            ref={imageRef}
            alt={alt}
            onLoad={(event) =>
              setImageInfo({
                file,
                width: event.currentTarget.naturalWidth,
                height: event.currentTarget.naturalHeight,
              })
            }
            onError={() => setImageInfo({ file, failed: true })}
          />
        ) : (
          <Icon icon={fileIcon} aria-hidden="true" />
        )}
      </span>
      <span className="file-upload__details">
        <strong className="file-upload__filename" title={file.name}>
          {file.name}
        </strong>
        <span className="file-upload__metadata">
          {currentInfo?.width ? `${currentInfo.width} × ${currentInfo.height} px · ` : null}
          {formatFileSize(file.size)}
          {currentInfo?.failed ? ' · Preview unavailable' : null}
        </span>
      </span>
    </>
  );
}

export const FileUpload = forwardRef(function FileUpload(
  {
    label,
    name,
    value,
    onChange,
    onBlur,
    accept,
    uploadHint,
    description,
    error,
    disabled = false,
    existingPreview,
    existingFile,
  },
  ref,
) {
  const id = useId();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [dropError, setDropError] = useState('');
  const [failedPreview, setFailedPreview] = useState(null);
  const hasSavedFile = !value && (existingFile || existingPreview);
  const uploadHintId = uploadHint && !value && !hasSavedFile ? `${id}-hint` : undefined;
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error || dropError ? `${id}-error` : undefined;
  const describedBy = [uploadHintId, descriptionId, errorId].filter(Boolean).join(' ') || undefined;

  function chooseFile(file) {
    setDropError('');
    onChange(file);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    if (event.dataTransfer.files.length !== 1) {
      setDropError('Drop one file at a time. No file was selected.');
      return;
    }
    chooseFile(event.dataTransfer.files[0]);
  }

  return (
    <div className="file-upload">
      <span className="file-upload__label" id={`${id}-label`}>
        {label}
      </span>
      <input
        ref={inputRef}
        className="file-upload__input"
        type="file"
        name={name}
        accept={accept}
        aria-label={`Upload ${label}`}
        aria-describedby={describedBy}
        aria-invalid={Boolean(error || dropError)}
        disabled={disabled}
        tabIndex={-1}
        onChange={(event) => {
          if (event.target.files?.[0]) chooseFile(event.target.files[0]);
          event.target.value = '';
        }}
      />
      {value ? (
        <div className="file-upload__selected">
          <FilePreview file={value} />
          <div className="file-upload__actions">
            <button
              ref={ref}
              type="button"
              onClick={() => inputRef.current?.click()}
              onBlur={onBlur}
              disabled={disabled}
              aria-label={`Replace ${label}`}
              aria-describedby={describedBy}
            >
              Replace
            </button>
            <button
              type="button"
              className="file-upload__remove"
              onClick={() => chooseFile(null)}
              disabled={disabled}
              aria-label={`Remove ${label}`}
            >
              Remove
            </button>
          </div>
        </div>
      ) : hasSavedFile ? (
        <div className="file-upload__selected">
          {existingFile ? (
            <FilePreview file={existingFile} alt={`Saved ${label}`} />
          ) : (
            <>
              <span className="file-upload__preview">
                {existingPreview.src && failedPreview !== existingPreview.src ? (
                  <img
                    src={existingPreview.src}
                    alt={`Saved ${label}`}
                    onError={() => setFailedPreview(existingPreview.src)}
                  />
                ) : (
                  <Icon icon={fileIcon} aria-hidden="true" />
                )}
              </span>
              <span className="file-upload__details">
                <strong className="file-upload__filename">Saved {label}</strong>
                {!existingPreview.src || failedPreview === existingPreview.src ? (
                  <span className="file-upload__metadata" role="status">
                    Preview unavailable. You can upload a replacement.
                  </span>
                ) : null}
              </span>
            </>
          )}
          <div className="file-upload__actions">
            <button
              ref={ref}
              type="button"
              onClick={() => inputRef.current?.click()}
              onBlur={onBlur}
              disabled={disabled}
              aria-label={`Replace ${label}`}
              aria-describedby={describedBy}
            >
              Replace
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`file-upload__dropzone${dragging ? ' is-dragging' : ''}`}
          role="group"
          aria-label={`${label} file drop area`}
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <Icon icon={upload} className="file-upload__icon" aria-hidden="true" />
          <span>
            <button
              ref={ref}
              type="button"
              onClick={() => inputRef.current?.click()}
              onBlur={onBlur}
              disabled={disabled}
              aria-label={`Upload a file for ${label}`}
              aria-describedby={describedBy}
            >
              Upload a file
            </button>{' '}
            or drag it here
          </span>
          {uploadHint ? (
            <span className="file-upload__hint" id={uploadHintId}>
              {uploadHint}
            </span>
          ) : null}
        </div>
      )}
      {description ? (
        <span className="file-upload__description" id={descriptionId}>
          {description}
        </span>
      ) : null}
      {error || dropError ? (
        <span className="field__error" id={errorId} role="alert">
          {error || dropError}
        </span>
      ) : null}
    </div>
  );
});
