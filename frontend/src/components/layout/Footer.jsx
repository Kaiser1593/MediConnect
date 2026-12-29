import Logo from "../common/Logo";

function Footer() {
  return (
    <footer className="footer">
      <Logo />
      <p>© {new Date().getFullYear()} MediConnect. Prise de rendez-vous médical en ligne.</p>
    </footer>
  );
}

export default Footer;
