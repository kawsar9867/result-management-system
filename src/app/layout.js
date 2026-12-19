import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";

export const metadata = {
  title: "EduFlow SMS | Professional Student Management System",
  description:
    "Modern educational SaaS dashboard for managing students, faculty, courses, attendance, examinations, results, fees, and institutional analytics.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
