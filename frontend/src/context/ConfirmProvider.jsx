import { useCallback, useState } from "react";

import ConfirmContext from "./ConfirmContext";
import Modal from "../components/common/Modal";

function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);

  const confirm = useCallback(
    (options) => new Promise((resolve) => setRequest({ ...options, resolve })),
    [],
  );

  const answer = (value) => {
    request.resolve(value);
    setRequest(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}

      {request && (
        <Modal title={request.title} onClose={() => answer(false)}>
          {request.message && <p>{request.message}</p>}
          <div className="modal-actions">
            <button type="button" className="button button-secondary" onClick={() => answer(false)}>
              Retour
            </button>
            <button type="button" className="button button-danger" onClick={() => answer(true)}>
              {request.confirmLabel}
            </button>
          </div>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}

export default ConfirmProvider;
