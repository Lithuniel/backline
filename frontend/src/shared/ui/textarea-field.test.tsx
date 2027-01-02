import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { TextAreaField } from '@/shared/ui/textarea-field';

describe('TextAreaField', () => {
  test('It labels the text area', () => {
    render(<TextAreaField label="Notas" name="notes" defaultValue="Pastillas cambiadas" />);

    expect(screen.getByLabelText('Notas')).toHaveValue('Pastillas cambiadas');
  });

  test('It links the error to the text area', () => {
    render(<TextAreaField label="Notas" name="notes" error="El texto es demasiado largo." />);

    expect(screen.getByLabelText('Notas')).toHaveAccessibleDescription(
      'El texto es demasiado largo.',
    );
  });

  test('It links both the hint and the error to the text area', () => {
    render(
      <TextAreaField
        label="Modificaciones"
        name="modifications"
        hint="Pastillas o puente."
        error="El texto es demasiado largo."
      />,
    );

    expect(screen.getByLabelText('Modificaciones')).toHaveAccessibleDescription(
      'Pastillas o puente. El texto es demasiado largo.',
    );
  });
});
