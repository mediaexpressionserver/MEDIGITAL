import React from "react";

export const metadata = {
  title: "ME Digital - Digital Marketing & Creative Solutions",
};

export default function HorizontalScrollLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // ⚠️ No <Header /> here, unlike the root layout
  return <>{children}</>;
}
