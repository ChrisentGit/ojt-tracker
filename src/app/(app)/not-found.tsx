import { NotFoundState } from "@/components/shared/not-found-state";

// Shown inside the app shell when a page calls notFound() (e.g. /reports/<bad week>).
export default function AppNotFound() {
  return <NotFoundState />;
}
