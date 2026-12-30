import { isValidElement, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { slug } from "@/lib/notes";

const text = (n: ReactNode): string =>
  typeof n === "string" || typeof n === "number" ? String(n)
    : Array.isArray(n) ? n.map(text).join("") : isValidElement<{ children?: ReactNode }>(n) ? text(n.props.children) : "";

/** Markdown with linkable headings. */
export const Md = ({ children }: { children: string }) => (
  <div className="prose">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
      h2: ({ children }) => <h2 id={slug(text(children))} className="scroll-mt-4">{children}</h2>,
      h3: ({ children }) => <h3 id={slug(text(children))} className="scroll-mt-4">{children}</h3>,
    }}>{children}</ReactMarkdown>
  </div>
);
