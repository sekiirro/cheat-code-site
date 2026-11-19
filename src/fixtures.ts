import {approvedRouteCatalog} from './approved-catalog';
import {routeCatalog} from './routes';

// Audit-only alias retained for coverage reports and unit tests. The website
// imports approvedRouteCatalog directly and does not depend on this module.
export const programDefinitions=routeCatalog;
export const catalogSourceRows=routeCatalog;
export const developmentFixtures=approvedRouteCatalog;
