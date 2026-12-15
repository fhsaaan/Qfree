import type { MDXComponents } from "mdx/types";
import { cn } from "@/lib/utils";

export const mdxComponents: MDXComponents = {
  h1: ({ className, ...props }) => (
    <h1
      className={cn(
        "mt-2 scroll-m-20 text-[30px] sm:text-[34px] font-bold tracking-tight text-[#0D1B2A] mb-5 leading-tight",
        className
      )}
      {...props}
    />
  ),
  h2: ({ className, ...props }) => (
    <h2
      className={cn(
        "mt-8 scroll-m-20 border-b border-[#E6E9EC] pb-2 text-2xl font-bold tracking-tight text-[#0D1B2A] first:mt-0 mb-4",
        className
      )}
      {...props}
    />
  ),
  h3: ({ className, ...props }) => (
    <h3
      className={cn(
        "mt-6 scroll-m-20 text-lg font-bold tracking-tight text-[#0D1B2A] mb-2",
        className
      )}
      {...props}
    />
  ),
  p: ({ className, ...props }) => (
    <p
      className={cn("text-[17px] leading-[1.7] text-[#1E293B] [&:not(:first-child)]:mt-4", className)}
      {...props}
    />
  ),
  code: ({ className, ...props }) => (
    <code
      className={cn(
        "relative rounded bg-[#E6E9EC] px-1.5 py-0.5 font-mono text-[14px] text-[#0D1B2A]",
        className
      )}
      {...props}
    />
  ),
  pre: ({ className, ...props }) => (
    <pre
      className={cn(
        "mb-4 mt-5 max-w-full overflow-x-auto rounded-xl bg-[#0D1B2A] p-4 text-slate-100 border border-[#233B54]",
        className
      )}
      {...props}
    />
  ),
  blockquote: ({ className, ...props }) => (
    <blockquote
      className={cn(
        "mt-5 border-l-4 border-[#1A73E8] pl-4 text-[#1E293B] bg-[#EBF3FE]/60 py-2.5 pr-4 rounded-r-lg",
        className
      )}
      {...props}
    />
  ),
};
