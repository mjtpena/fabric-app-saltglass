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
export class Depot {
  @uuid() id!: string;
  @text({ min: 3, max: 60 }) name!: string;
  @decimal() stockTonnes!: number;
  @decimal() capacityTonnes!: number;
  @int() brineLitres!: number;
  @int() trucks!: number;
  @text({ min: 1, max: 255 }) createdBy!: string;
}
