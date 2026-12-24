// src/common/span-attributes-with-logic-attached.ts
/**
* If this attribute is attached to a transaction, the Next.js SDK will drop that transaction.
*/
const TRANSACTION_ATTR_SHOULD_DROP_TRANSACTION = "bugtrack.drop_transaction";
const TRANSACTION_ATTR_BUGTRACK_ROUTE_BACKFILL = "bugtrack.route_backfill";
const ATTR_NEXT_PAGES_API_ROUTE_TYPE = "executing api route (pages)";
export { ATTR_NEXT_PAGES_API_ROUTE_TYPE, TRANSACTION_ATTR_BUGTRACK_ROUTE_BACKFILL, TRANSACTION_ATTR_SHOULD_DROP_TRANSACTION };

//# sourceMappingURL=span-attributes-with-logic-attached.js.map