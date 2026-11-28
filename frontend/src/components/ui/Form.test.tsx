import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as reactContainerRenderer } from '@astrojs/react';
import Form from './Form.astro';
import { test, expect, beforeEach } from 'vitest';

let container: AstroContainer;

beforeEach(async () => {
  // The form includes the React toast, so the container needs the React renderer.
  const renderers = await loadRenderers([reactContainerRenderer()]);
  container = await AstroContainer.create({ renderers });
});

test('Form renders with all fields', async () => {
  const html = await container.renderToString(Form, {
    props: {
      inputs: [
        { name: 'name', label: 'Name' },
        { name: 'subject', label: 'Subject' },
      ],
      textarea: { name: 'message', label: 'Message' },
      button: 'Send',
    },
  });

  expect(html).toContain('Name');
  expect(html).toContain('Subject');
  expect(html).toContain('Message');
  expect(html).toContain('Send');
});

test('Form has the hidden honeypot field and the API length limits', async () => {
  const html = await container.renderToString(Form, {
    props: {
      inputs: [
        { name: 'name', label: 'Name' },
        { name: 'subject', label: 'Subject' },
      ],
      textarea: { name: 'message', label: 'Message' },
    },
  });

  expect(html).toMatch(/<input[^>]*name="website"[^>]*tabindex="-1"/);
  expect(html).toContain('aria-hidden="true"');
  expect(html).toContain('maxlength="100"');
  expect(html).toContain('maxlength="150"');
  expect(html).toContain('maxlength="5000"');
});
