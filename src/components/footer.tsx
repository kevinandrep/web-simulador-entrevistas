import Link from "next/link";
import { Github } from "lucide-react";

export function Footer() {
  return (
    <footer className="site-footer shell">
      <Link href="/" className="footer-brand">
        ensayo.
      </Link>
      <p>Hecho para practicar, no para ponerte una nota.</p>
      <a
        className="author-credit"
        href="https://github.com/kevinandrep"
        target="_blank"
        rel="noopener noreferrer"
      >
        Hecho por <Github size={17} aria-hidden="true" />
        <span>@kevinandrep</span>
      </a>
      <Link href="/privacy">Privacidad y límites</Link>
    </footer>
  );
}
