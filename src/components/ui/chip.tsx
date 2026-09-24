import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const chipVariants = cva(
  "inline-flex h-5 w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-[10px] px-2 text-xs font-medium [&>svg]:size-3! [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        neutral: "bg-muted text-muted-foreground",
        warning: "bg-warning/15 text-warning dark:bg-warning/20",
        success: "bg-primary/10 text-primary dark:bg-primary/20",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export type ChipVariant = NonNullable<VariantProps<typeof chipVariants>["variant"]>;

function Chip({
  className,
  variant,
  dot = false,
  children,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof chipVariants> & { dot?: boolean }) {
  return (
    <span data-slot="chip" className={cn(chipVariants({ variant }), className)} {...props}>
      {dot && <span className="size-1.5 shrink-0 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export { Chip, chipVariants };
