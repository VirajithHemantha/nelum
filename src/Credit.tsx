/** The maker's line under every design's footer. `tone` is the strip's background colour. */
export default function Credit({ tone = "#0b2c20", hidden = false }: { tone?: string; hidden?: boolean }) {
  return (
    <div inert={hidden} className="px-16 pt-3 text-center" style={{ background: tone, paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
      <p className="text-[#D4AF37] text-xs mt-2 font-sans tracking-wider leading-relaxed">
        Want a beautiful wedding website like this? Create yours with{" "}
        <a target="_blank" rel="noreferrer" className="inline-block py-1 text-white hover:text-[#D4AF37] underline underline-offset-4" href="https://wa.me/94707819074">
          invitemint
        </a>
      </p>
    </div>
  );
}
