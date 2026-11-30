import type { Metadata } from "next";
import FeedComponent from "@/feed/componentes/FeedComponent";


export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function InitialPage() {
  return (
    <div className="mb-20 w-full">
      <FeedComponent discoveryContext="home" />
    </div>
  );
}
