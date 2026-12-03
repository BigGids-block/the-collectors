"use client";
import type { ReactNode } from "react";
import { useState } from "react";
import type { Mechanism } from "@/lib/types";
import Template from "./Template";

export default function StealCard({ m, extra }: { m: Mechanism; extra?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(m.template);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  return (
    <div className="steal" id={m.slug}>
      <div className="steal-head">
        <h3>{m.name}</h3>
        <button type="button" className={`btn ghost sm ${copied ? "copied" : ""}`} onClick={copy} aria-live="polite">
          {copied ? "Copied" : "Copy template"}
        </button>
      </div>
      <p className="plain">{m.plain}</p>
      <Template text={m.template} />
      {extra}
    </div>
  );
}
