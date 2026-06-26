import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChainForge Ledger | Multi-Asset Internal Ledger & Deposit/Withdrawal Management System",
  description: "Next-generation high-performance internal double-entry accounting and asset liquidity pool tracking for corporate environments.",
  icons: {
    icon: "/favicon.ico",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" id="root-html">
      <head>
        {/* Inline script to prevent theme flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const savedTheme = localStorage.getItem('cf_theme');
                if (savedTheme === 'light') {
                  document.documentElement.classList.remove('dark');
                  document.documentElement.classList.add('light');
                } else {
                  document.documentElement.classList.add('dark');
                  document.documentElement.classList.remove('light');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="antialiased min-h-screen relative bg-background text-foreground cyber-grid transition-colors duration-300">
        {/* Background ambient glowing nodes for futuristic feel */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] radial-glow-cyan pointer-events-none" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] radial-glow-purple pointer-events-none" />
        </div>
        
        {/* Main Application Container */}
        <div className="relative z-10">
          {children}
        </div>
      </body>
    </html>
  );
}
