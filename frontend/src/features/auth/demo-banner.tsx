import { texts } from '@/shared/messages/texts';
import { logoutAction } from './actions';

export function DemoBanner() {
  return (
    <div
      role="region"
      aria-label={texts.demo.bannerLabel}
      className="border-b border-line bg-muted text-ink"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 px-4 text-sm">
        <p className="py-2 font-medium">{texts.demo.banner}</p>
        <form action={logoutAction}>
          <button type="submit" className="min-h-touch font-semibold text-link underline">
            {texts.demo.exit}
          </button>
        </form>
      </div>
    </div>
  );
}
