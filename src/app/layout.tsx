import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import {
  APPLE_ICON,
  IOS_SPLASH_SCREENS,
  iosSplashMedia,
  iosSplashPath,
} from "@/lib/pwa";
import { BASE_OPEN_GRAPH, SITE_DESCRIPTION, SITE_URL } from "@/lib/seo";
import { InstallPromptCatcher } from "@/components/pwa/install-prompt-catcher";

import { GoogleAnalytics } from "./google-analytics";
import { PosthogAnalytics } from "./posthog-analytics";
import Providers from "./providers";

const pretendard = localFont({
  src: [
    { path: "./fonts/Pretendard-Regular.subset.woff2", weight: "400" },
    { path: "./fonts/Pretendard-Medium.subset.woff2", weight: "500" },
    { path: "./fonts/Pretendard-Bold.subset.woff2", weight: "700" },
  ],
  variable: "--font-pretendard",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "마이뉴티",
    template: "%s · 마이뉴티",
  },
  description: SITE_DESCRIPTION,
  openGraph: BASE_OPEN_GRAPH,
  twitter: { card: "summary_large_image" },
  // 기본은 색인 차단. 검색에 노출할 페이지만 `publicPage`로 푼다
  robots: { index: false, follow: false },
  // 네이버 서치어드바이저 사이트 소유 확인. 값은 공개 확인용이라 비밀이 아니다
  verification: {
    other: {
      "naver-site-verification": "dcbde3834fa1b1f6a80433d1d4a4b8cafcf3be20",
    },
  },
  icons: { apple: APPLE_ICON.path },
  appleWebApp: {
    title: "마이뉴티",
    startupImage: IOS_SPLASH_SCREENS.map((screen) => ({
      url: iosSplashPath(screen),
      media: iosSplashMedia(screen),
    })),
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${pretendard.variable} h-full`}>
      <body className="min-h-dvh">
        <div className="mx-auto flex min-h-dvh w-full max-w-app flex-col bg-background">
          <Providers>{children}</Providers>
        </div>
        <InstallPromptCatcher />
        <GoogleAnalytics />
        <PosthogAnalytics />
      </body>
    </html>
  );
}
