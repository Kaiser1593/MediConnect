// const confirm = useConfirm();
// if (!(await confirm({ title, message, confirmLabel }))) return;

import { useContext } from "react";

import ConfirmContext from "../context/ConfirmContext";

const useConfirm = () => useContext(ConfirmContext);

export default useConfirm;
