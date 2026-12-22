import Link from "next/link";
import { AudioLines, ArrowUpRight } from "lucide-react";
import { getOptionalSession } from "@/lib/session";
import { ThemeToggle } from "./theme-toggle";

export async function Header({ signedIn }: { signedIn?: boolean }) {
  const authenticated = signedIn ?? Boolean(await getOptionalSession());
  return (
    <header className="site-header">
      <Link href="/" className="brand" aria-label="Ensayo, inicio">
        <span className="brand-mark">
          <AudioLines size={23} />
        </span>
        ensayo<span className="brand-dot">.</span>
      </Link>
      <nav aria-label="Navegación principal">
        <ThemeToggle />
        <Link href="/example" className="nav-example">
          Ver un ejemplo
        </Link>
        <Link
          href={authenticated ? "/dashboard" : "/login"}
          className="button small outline"
        >
          {authenticated ? "Mi espacio" : "Entrar con Google"}
          <ArrowUpRight size={16} />
        </Link>
        {authenticated && (
          <form method="POST" action="/auth/signout">
            <button type="submit" className="header-signout">
              Cerrar sesión
            </button>
          </form>
        )}
      </nav>
    </header>
  );
}
