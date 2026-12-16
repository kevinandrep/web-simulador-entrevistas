import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Ensayo — Tu próxima entrevista empieza aquí",
  description:
    "Un espacio para practicar entrevistas por voz, ordenar tus ideas y descubrir qué puedes mejorar. Demo gratuita con situaciones ficticias.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
