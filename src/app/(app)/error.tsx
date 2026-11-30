"use client";

import { ErrorState } from "@/components/shared/error-state";

// Catches errors in app pages; the header and bottom nav stay usable around it.
export default function AppError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState {...props} />;
}
