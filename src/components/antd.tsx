"use client";

import { App, ConfigProvider, theme as antdTheme } from "antd";
import idID from "antd/locale/id_ID";

// Theme tokens mirror the Wonder "connect" file — keep in sync with
// the --color-oc-* tokens in globals.css.
export default function AntdProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ConfigProvider
      locale={idID}
      theme={{
        cssVar: { prefix: "oc" },
        algorithm: antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: "#3b61f6",
          colorInfo: "#3ba6f1",
          colorSuccess: "#389e0d",
          colorWarning: "#d48806",
          colorError: "#ff4d4f",
          colorTextBase: "#17191f",
          colorBgLayout: "#f3f4f8",
          borderRadius: 8,
          fontFamily: "var(--font-inter), Inter, ui-sans-serif, system-ui, sans-serif",
        },
        components: {
          Layout: { siderBg: "#0b1f4d", headerBg: "#ffffff" },
        },
      }}
    >
      <App>{children}</App>
    </ConfigProvider>
  );
}
