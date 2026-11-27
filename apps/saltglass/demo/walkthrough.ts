import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Saltglass: winter salt burn, fleet sizing, and callout readiness',
  persona: 'demo-manager',
  scenes: [
    {
      id: 'hook',
      say: [
        'Every winter storm drains a salt barn at a different rate depending on pavement temperature.',
        'Saltglass lines up all six depots as frosted hourglasses on a cold barn workbench.',
        'The width of each glass neck shows hourly salt burn, and the upper chamber shows stock against capacity.',
      ],
      async run(h) {
        await h.goto('/', 'demo-manager');
        await h.pause(1200);
        await h.spotlight(h.page.getByTestId('stage-svg'), 1200);
        await h.pause(1400);
      },
    },
    {
      id: 'lenses',
      say: [
        'Switching to the Runout lens marks the exact etched hour where North Ridge Barn empties.',
        'The Trucks lens flags Cedar Creek Yard as two plows short for its priority return cycles.',
      ],
      async run(h) {
        const lensGroup = h.page.getByRole('radiogroup', { name: 'Lens' });
        await h.click(lensGroup.getByRole('radio', { name: 'Runout' }));
        await h.pause(1200);
        await h.click(lensGroup.getByRole('radio', { name: 'Trucks' }));
        await h.pause(1200);
      },
    },
    {
      id: 'today-focus',
      say: [
        'The Today panel ranks runouts, late deliveries, truck shortages, and open callouts.',
        'Clicking North Ridge Barn scrubs the workbench straight to hour eleven, where the upper chamber runs dry.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('button', { name: /North Ridge Barn runs out/i }).first());
        await h.pause(1600);
      },
    },
    {
      id: 'view-as',
      say: [
        'Depot supervisors update stock and deliveries, while only the Maintenance Manager signs off callout levels.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('radio', { name: /Supervisor/i }));
        await h.pause(1000);
        await h.click(h.page.getByRole('radio', { name: /Manager/i }));
        await h.pause(900);
      },
    },
    {
      id: 'callout-board',
      say: [
        'On the Callout Board, North Ridge Barn carries a mutual-aid recommendation because its hour-thirteen delivery lands after runout.',
        'Choosing standby below the model requires a logged thirty-character justification.',
      ],
      async run(h) {
        await h.goto('/callouts');
        await h.pause(1000);
        await h.select(h.page.getByLabel('Chosen level'), 'Stand by');
        await h.fill(
          h.page.getByLabel(/Override reason/i),
          'Neighbouring county confirmed an early 30-tonne rock salt transfer before storm hour nine.',
        );
        await h.click(h.page.getByRole('button', { name: 'Record callout' }));
        await h.pause(1500);
      },
    },
    {
      id: 'mutual-aid',
      say: [
        'When you do need salt from a neighbour, Mutual-Aid Note drafts the exact shortfall for copy-only dispatch.',
        'Honest salt timelines and logged winter callouts, built on Microsoft Fabric Apps.',
      ],
      async run(h) {
        await h.goto('/mutual-aid');
        await h.pause(1800);
      },
    },
  ],
};
