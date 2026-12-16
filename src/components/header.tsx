import Link from "next/link";
import { AudioLines, ArrowUpRight } from "lucide-react";
export function Header({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <header className="site-header">
      <Link href="/" className="brand" aria-label="Ensayo, inicio">
        <span className="brand-mark">
          <AudioLines size={23} />
        </span>
        ensayo<span className="brand-dot">.</span>
      </Link>
      <nav aria-label="Navegación principal">
        <Link href="/example" className="nav-example">
          Ver un ejemplo
        </Link>
        <Link
          href={signedIn ? "/dashboard" : "/login"}
          className="button small outline"
        >
          {signedIn ? "Mi espacio" : "Entrar con Google"}
          <ArrowUpRight size={16} />
        </Link>
      </nav>
    </header>
  );
}
