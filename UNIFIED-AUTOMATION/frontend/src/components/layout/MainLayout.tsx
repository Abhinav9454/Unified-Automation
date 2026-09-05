import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { PageSkeleton } from "../common/PageSkeleton";
import { AppLayout } from "./AppLayout";

export function MainLayout() {
  return (
    <AppLayout>
      <div className="page-transition-shell">
        <Suspense fallback={<PageSkeleton variant="dashboard" />}>
          <Outlet />
        </Suspense>
      </div>
    </AppLayout>
  );
}
