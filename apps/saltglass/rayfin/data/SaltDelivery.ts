import { date, decimal, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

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
export class SaltDelivery {
  @uuid() id!: string;
  @uuid() depotId!: string;
  @date() expectedAt!: Date;
  @decimal() tonnes!: number;
  @set('ordered', 'in-transit', 'received') status!: 'ordered' | 'in-transit' | 'received';
  @text({ min: 1, max: 255 }) createdBy!: string;
}
