import { Link } from "react-router-dom";

function Logo({ onClick }) {
  return (
    <Link to="/" className="logo" onClick={onClick}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <rect x="7" y="0.5" width="6" height="19" rx="3" fill="currentColor" />
        <rect className="logo-link" x="0.5" y="7" width="19" height="6" rx="3" />
      </svg>
      MediConnect
    </Link>
  );
}

export default Logo;
