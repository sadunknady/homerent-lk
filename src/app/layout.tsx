import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ 
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"], // අවශ්‍ය font weights පමණක් තෝරා ගැනීම
});




export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.className}>
      <body suppressHydrationWarning={true} style={{ margin: 0, padding: 0 }}>
        {children}
      </body>
    </html>
  );
}



export const metadata = {
  title: 'HomeRent.lk - Find Your Perfect Home in Sri Lanka',
  description: 'Sri Lanka Real Estate and Property Rental Portal',
  icons: {
    icon: '/logo1.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
};