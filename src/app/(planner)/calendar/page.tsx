"use client";
import dynamic from "next/dynamic";
import { LoadingState } from "@/components/shared";
const PlannerCalendar = dynamic(() => import("@/components/planner-calendar"), {
  ssr: false,
  loading: () => <LoadingState />,
});
export default function CalendarPage() {
  return <PlannerCalendar />;
}
