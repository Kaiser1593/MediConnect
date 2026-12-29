function Loading({ children = "Chargement…" }) {
  return (
    <p className="route-loading" role="status">
      {children}
    </p>
  );
}

export default Loading;
