import type { Metadata } from "next";
import { Oxanium, Source_Code_Pro } from "next/font/google";
import "./globals.css";
import ClientBody from "./ClientBody";

const oxanium = Oxanium({
  variable: "--font-oxanium",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const sourceCodePro = Source_Code_Pro({
  variable: "--font-source-code-pro",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "22-Automations | Robot Arm AI Training, Predictive Maintenance & IndusEye RS3",
  description: "22-Automations trains 6-axis robot arms for welding, painting, and other jobs, delivers AI predictive maintenance for industries, and builds IndusEye RS3 24 GHz radar access hardware. Engineered in Ontario.",
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "22-Automations",
  "url": "https://22automations.com",
  "description": "AI training for 6-axis robot arms (welding, painting), predictive maintenance for industries, and IndusEye RS3 24 GHz FMCW radar access hardware.",
  "knowsAbout": [
    "IndusEye RS3 24 GHz FMCW Radar",
    "AI Training for 6-Axis Robot Arms",
    "Robotic Welding & Painting",
    "Predictive Maintenance",
    "Auto Spa & Car Wash Access Automation",
    "Industrial Entrance Sensing"
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${oxanium.variable} ${sourceCodePro.variable} font-sans`}>
      <head>
        <meta
          httpEquiv="Content-Security-Policy"
          content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https://images.unsplash.com; media-src 'self'; connect-src 'self' https://formsubmit.co; worker-src 'self'; manifest-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self' https://formsubmit.co;"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationSchema).replace(/</g, "\\u003c"),
          }}
        />
      </head>
      <body suppressHydrationWarning className="antialiased bg-background text-foreground">
        <ClientBody>{children}</ClientBody>
      </body>
    </html>
  );
}
