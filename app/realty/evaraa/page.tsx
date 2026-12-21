import type { Metadata } from "next";
import { Evaraa } from "@/components/evaraa/Evaraa";
import "@/components/evaraa/evaraa.css";

export const metadata: Metadata = {
  title: "Evaraa",
  description: "Evaraa by Dee Vee, Naya Raipur: pick a floor, step inside a home and see its plan.",
};

/** Evaraa's own immersive page; it brings its own header (SiteHeader steps aside here). */
export default function EvaraaPage() {
  return <Evaraa />;
}
