import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-sm font-semibold tracking-tight transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.02] hover:ring-2 hover:ring-[#C85A32]/45 active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "border border-white/40 bg-gradient-to-r from-[#C85A32] via-[#D4653F] to-[#B84B25] text-[#FAF6F0] shadow-[0_10px_26px_-6px_rgba(200,90,50,0.5),inset_0_1.5px_1px_rgba(255,255,255,0.45),inset_0_14px_18px_-12px_rgba(255,255,255,0.28)] hover:brightness-110 hover:shadow-[0_16px_34px_-6px_rgba(200,90,50,0.65),inset_0_1.5px_1px_rgba(255,255,255,0.65)]",
        accent:
          "border border-[#C85A32]/30 bg-[#F3DFD0] text-[#2C150E] shadow-[0_8px_20px_-6px_rgba(200,90,50,0.25),inset_0_1.5px_1px_rgba(255,255,255,0.85)] hover:bg-[#ecd0bc]",
        secondary:
          "border border-[#C85A32]/30 bg-[#C85A32]/12 text-[#2C150E] backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] hover:border-[#C85A32]/55 hover:bg-[#C85A32]/20 dark:border-[#E8A284]/30 dark:bg-[#C85A32]/20 dark:text-[#FAF6F0] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] dark:hover:bg-[#C85A32]/30",
        outline:
          "border border-[#C85A32]/30 bg-white/60 text-[#2C150E] backdrop-blur-2xl shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.9),0_8px_20px_-8px_rgba(72,29,14,0.12)] hover:border-[#C85A32]/65 hover:bg-white/85 dark:border-[#E8A284]/25 dark:bg-white/[0.07] dark:text-[#FAF6F0] dark:shadow-[inset_0_1.5px_1px_rgba(255,246,238,0.25)] dark:hover:border-[#D96B43]/65 dark:hover:bg-white/[0.14]",
        ghost:
          "text-[#6E4538] hover:bg-[#C85A32]/12 hover:text-[#2C150E] dark:text-[#E2C8BA] dark:hover:bg-[#C85A32]/20 dark:hover:text-[#FAF6F0]",
        destructive:
          "bg-rose-600 text-white shadow-sm hover:bg-rose-500",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-xl px-3 text-xs",
        lg: "h-11 rounded-2xl px-6 text-sm",
        icon: "h-9 w-9 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        data-magnetic="true"
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
