import type { Metadata } from "next";
import { Anton, Work_Sans, Space_Mono } from "next/font/google";
import "./globals.css";

const display = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
});

const body = Work_Sans({
  subsets: ["latin"],
  variable: "--font-body",
});

const mono = Space_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Peladinha",
  description: "Sorteio de times, ranking e estatísticas da pelada",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body
        className={`${display.variable} ${body.variable} ${mono.variable} font-body bg-pitch-950 text-chalk min-h-screen bg-pitch-lines`}
      >
        <div className="max-w-3xl mx-auto px-4 pb-24">{children}</div>
      </body>
    </html>
  );
}
