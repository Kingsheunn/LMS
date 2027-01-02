"use client";

import { Button } from "@/components/ui/button";

export function PrintCertificate() {
  return <Button className="print:hidden" onClick={() => window.print()}>Print or save PDF</Button>;
}
