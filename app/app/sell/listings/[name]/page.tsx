"use client";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { ListingPage } from "@/components/listing-page";

function Body() {
  return <ListingPage name={String(useParams().name ?? "")} mode="seller" />;
}

export default function Page() {
  return <Suspense fallback={null}><Body /></Suspense>;
}
