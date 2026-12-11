import type { Metadata, Viewport } from "next";
import "./globals.css";
import { QueryProvider } from "@/components/QueryProvider";
import { PlayerProvider } from "@/context/PlayerContext";
import { AppLayout } from "@/components/AppLayout";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "MUSICVERSE — Your Music. Your Universe.",
  description:
    "A multilingual music discovery and playback experience.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("musicverse_theme_v1");var idx=localStorage.getItem("musicverse_profiles_v1");if(idx){var p=JSON.parse(idx);if(p&&p.activeProfileId){var d=localStorage.getItem("musicverse_profile_data_v1_"+p.activeProfileId);if(d){var parsed=JSON.parse(d);if(parsed&&(parsed.theme==="light"||parsed.theme==="dark")){t=parsed.theme;}}}}if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t);}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full md:h-full md:overflow-hidden font-sans">
        <QueryProvider>
          <PlayerProvider>
            <AppLayout>{children}</AppLayout>
          </PlayerProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
