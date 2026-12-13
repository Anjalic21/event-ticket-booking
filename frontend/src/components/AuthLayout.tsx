import type { ReactNode } from "react";
import { BrandLogo } from "./BrandLogo";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--color-surface-light)] px-4 py-10 sm:px-6">
      <section className="w-full max-w-md rounded-2xl border border-[var(--color-border-subtle)] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <div className="mb-4 flex justify-center">
            <BrandLogo tone="light" size="md" showTagline />
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
            {title}
          </h1>

          <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
            {subtitle}
          </p>
        </div>

        {children}

        {footer && (
          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-[var(--color-text-secondary)]">
            {footer}
          </div>
        )}
      </section>
    </main>
  );
}
