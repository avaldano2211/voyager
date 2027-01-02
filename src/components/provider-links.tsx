import type { Link } from "@/lib/providers";

export function ProviderLinks({ title, links }: { title: string; links: Link[] }) {
  return (
    <div className="grid gap-2">
      <h3 className="subtitle">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {links.map((link) => (
          <a key={link.name} href={link.url} target="_blank" rel="noreferrer" className="button-outline">
            {link.name}
          </a>
        ))}
      </div>
    </div>
  );
}
