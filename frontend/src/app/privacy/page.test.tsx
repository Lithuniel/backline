import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import PrivacyPage, { metadata } from '@/app/privacy/page';

describe('PrivacyPage', () => {
  test('It says who is responsible and how to contact', () => {
    render(<PrivacyPage />);

    expect(screen.getByText(/Jorge Cidre Fernández/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'contacto@backlineapp.es' })).toHaveAttribute(
      'href',
      'mailto:contacto@backlineapp.es',
    );
  });

  test.each([
    'Qué datos se guardan',
    'Qué datos se usan por seguridad',
    'Para qué se usan',
    'Quién más interviene',
    'Cuánto tiempo se guardan',
    'Tus derechos',
    'Cookies',
  ])('It explains «%s»', (title) => {
    render(<PrivacyPage />);

    expect(screen.getByRole('heading', { level: 2, name: title })).toBeVisible();
  });

  test('It names every company that handles personal data', () => {
    render(<PrivacyPage />);

    for (const company of ['Hetzner', 'Backblaze', 'Mailjet', 'IONOS']) {
      expect(screen.getByText(new RegExp(`^${company},`))).toBeVisible();
    }
  });

  test('It stays out of search engines', () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
