"use client";

import { UnexpectedError } from "./unexpected-error";

export default function Error({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <UnexpectedError onRetry={retry} />;
}
