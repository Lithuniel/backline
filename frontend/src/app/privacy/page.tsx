import type { Metadata } from 'next';
import Link from 'next/link';
import { privacy } from '@/shared/messages/privacy';
import { texts } from '@/shared/messages/texts';

export const metadata: Metadata = {
  title: privacy.title,
  robots: { index: false, follow: false },
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-2">
        <Link
          href="/"
          className="inline-flex min-h-touch items-center self-start font-semibold text-link underline"
        >
          {texts.states.backHome}
        </Link>
        <h1 className="text-2xl font-bold text-ink">{privacy.title}</h1>
        <p className="text-sm text-ink-soft">{privacy.updated}</p>
      </header>
      {privacy.sections.map((section) => (
        <section key={section.title} className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-ink">{section.title}</h2>
          {section.items && (
            <ul className="flex list-disc flex-col gap-2 pl-5 text-ink-soft">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {section.paragraphs?.map((paragraph) => (
            <p key={paragraph} className="text-ink-soft">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
      <a
        href={`mailto:${privacy.contact}`}
        className="inline-flex min-h-touch items-center self-start font-semibold text-link underline"
      >
        {privacy.contact}
      </a>
    </main>
  );
}
