import { boolean, date, decimal, entity, role, text, uuid } from '@microsoft/rayfin-core';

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
export class Storm {
  @uuid() id!: string;
  @text({ min: 3, max: 60 }) name!: string;
  @date() startsAt!: Date;
  @date() endsAt!: Date;
  @decimal() snowCm!: number;
  @decimal() pavementTempC!: number;
  @boolean() freezingRain!: boolean;
  @text({ min: 1, max: 255 }) createdBy!: string;
}
