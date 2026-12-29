function Message({ type = "error", children }) {
  if (!children) return null;

  return (
    <div className={`form-message ${type}`} role="alert">
      {children}
    </div>
  );
}

export default Message;
