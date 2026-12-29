import { useState } from "react";
import { DownloadSimpleIcon, FilePdfIcon, ImageIcon } from "@phosphor-icons/react";

import { DOCUMENT_CATEGORIES } from "../../utils/appointments";
import { downloadFile } from "../../utils/download";
import { formatFileSize, formatTimestamp } from "../../utils/format";

function DocumentRow({ document, onError, children }) {
  const [isDownloading, setIsDownloading] = useState(false);
  const Icon = document.mime_type === "application/pdf" ? FilePdfIcon : ImageIcon;

  const handleDownload = async () => {
    setIsDownloading(true);
    onError("");

    try {
      await downloadFile(`/documents/${document.id}/file`, document.name);
    } catch {
      onError(`« ${document.name} » n’a pas pu être téléchargé. Réessayez.`);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="row">
      <div className="person">
        <span className="document-icon">
          <Icon size={24} aria-hidden="true" />
        </span>
        <div>
          <strong>{DOCUMENT_CATEGORIES[document.category]}</strong>
          <span className="document-name">{document.name}</span>
          <span>
            {document.doctor_name && `${document.doctor_name}, `}
            {formatTimestamp(document.created_at)}, {formatFileSize(document.size)}
          </span>
        </div>
      </div>

      <div className="row-actions">
        <button
          type="button"
          className="button button-secondary button-small"
          onClick={handleDownload}
          disabled={isDownloading}
          aria-label={`Télécharger ${document.name}`}
        >
          <DownloadSimpleIcon size={18} aria-hidden="true" />
          Télécharger
        </button>
        {children}
      </div>
    </div>
  );
}

export default DocumentRow;
