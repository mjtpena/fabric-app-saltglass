import { date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.decidedBy),
})
export class Callout {
  @uuid() id!: string;
  @uuid() depotId!: string;
  @uuid() stormId!: string;
  @set('standby', 'call-in', 'mutual-aid') level!: 'standby' | 'call-in' | 'mutual-aid';
  @set('standby', 'call-in', 'mutual-aid') modelLevel!: 'standby' | 'call-in' | 'mutual-aid';
  @text({ max: 400 }) reason!: string;
  @text({ min: 1, max: 255 }) decidedBy!: string;
  @date() decidedAt!: Date;
}
