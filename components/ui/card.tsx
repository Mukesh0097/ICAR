import { cn } from "@/lib/utils";

export const Card = ({ className, ...props }: React.ComponentProps<"div">) =>
  <div className={cn("rounded-xl border bg-card p-4 shadow-xs sm:p-5", className)} {...props} />;
