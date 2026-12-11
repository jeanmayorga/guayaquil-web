import { cn } from "@/lib/utils";

interface BadgeProps {
  children?: React.ReactNode;
  active?: boolean;
}
export function Badge({ children, active }: BadgeProps) {
  return (
    <div
      className={cn(
        "px-3 py-1 z-20 text-xs rounded-full bg-secondary text-foreground inline-flex items-center gap-1 font-medium shadow-md",
        active && "bg-primary text-primary-foreground",
      )}
    >
      {children}
    </div>
  );
}
