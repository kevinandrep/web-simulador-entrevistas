import Link from "next/link";
import { Header } from "@/components/header";
export default function NotFound() {
  return (
    <>
      <Header />
      <main className="shell prose-page">
        <h1>No encontramos esa práctica.</h1>
        <p>Puede que se haya eliminado o que pertenezca a otra cuenta.</p>
        <Link href="/dashboard" className="button primary">
          Volver a mis prácticas
        </Link>
      </main>
    </>
  );
}
