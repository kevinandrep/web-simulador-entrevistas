import type { Metadata } from "next";
import "./globals.css";
import { Footer } from "@/components/footer";
import { themeBootstrap } from "@/lib/theme";
export const metadata: Metadata = {
  title: "Ensayo — Tu próxima entrevista empieza aquí",
  description:
    "Un espacio para practicar entrevistas por voz, ordenar tus ideas y descubrir qué puedes mejorar. Demo gratuita con situaciones ficticias.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>
        {children}
        <Footer />
      </body>
    </html>
  );
}
