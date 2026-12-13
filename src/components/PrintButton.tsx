import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Imprime a página atual (o navegador oferece "Salvar como PDF"). */
export function PrintButton({ label = "Imprimir / PDF" }: { label?: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="no-print"
      onClick={() => window.print()}
    >
      <Printer className="h-4 w-4" /> {label}
    </Button>
  );
}
