// Tombol ⓘ dengan tooltip berisi rumus dan arti singkatnya (untuk presentasi lisan).
import { Tooltip } from 'radix-ui';
import { Info } from 'lucide-react';

export function PanelTooltip({ children, ...props }) {
  return (
    <Tooltip.Portal>
      <Tooltip.Content
        sideOffset={6}
        collisionPadding={12}
        className="z-50 max-w-[22rem] rounded-lg border border-garis bg-panel px-4 py-3 text-sm leading-relaxed text-teks shadow-xl shadow-carbon/30"
        {...props}
      >
        {children}
        <Tooltip.Arrow className="fill-[var(--panel)]" />
      </Tooltip.Content>
    </Tooltip.Portal>
  );
}

export function InfoRumus({ label, rumus, arti }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          type="button"
          aria-label={`Rumus ${label}`}
          className="inline-flex size-6 items-center justify-center rounded-full align-middle text-redup transition-colors hover:text-aksen"
          data-ekspor-abaikan="ya"
        >
          <Info className="size-4" aria-hidden="true" />
        </button>
      </Tooltip.Trigger>
      <PanelTooltip>
        <p className="font-medium">{label}</p>
        <div className="angka mt-2 space-y-1 text-[0.8rem] whitespace-pre-line text-aksen">{rumus}</div>
        {arti && <p className="mt-2 text-redup">{arti}</p>}
      </PanelTooltip>
    </Tooltip.Root>
  );
}
