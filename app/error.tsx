"use client";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Card className="mx-auto max-w-md text-center">
      <TriangleAlert className="mx-auto mb-3 size-8 text-warning" />
      <p className="font-semibold">Something went wrong</p>
      <p className="mt-1 text-sm text-muted-foreground">Check that the database is reachable, then retry. The server log has the exact error.</p>
      <Button className="mt-4" onClick={reset}>Retry</Button>
    </Card>
  );
}
