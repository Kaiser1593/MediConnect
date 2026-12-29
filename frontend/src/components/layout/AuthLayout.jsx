// Mise en page commune aux quatre écrans d'authentification.

import SlotWeek from "../common/SlotWeek";

function AuthLayout({ title, intro, formTitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-aside">
        <div>
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
        <SlotWeek />
      </div>

      <div className="auth-content">
        <div className="auth-form-area">
          <h2>{formTitle}</h2>
          {children}
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
