import { decimal, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
})
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
})
export class PlowRoute {
  @uuid() id!: string;
  @uuid() depotId!: string;
  @text({ min: 3, max: 60 }) name!: string;
  @decimal() laneKm!: number;
  @int() priority!: number;
  @int() cycleMin!: number;
  @text({ min: 1, max: 255 }) createdBy!: string;
}
