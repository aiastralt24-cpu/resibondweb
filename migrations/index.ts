import * as migration_20261215_061250_baseline from './20261215_061250_baseline';
import * as migration_20261215_061251_add_mfa from './20261215_061251_add_mfa';
import * as migration_20261215_090540_seo_tools from './20261215_090540_seo_tools';
import * as migration_20261216_070000_audit_logs from './20261216_070000_audit_logs';
import * as migration_20261216_080000_page_copy_and_image_alt from './20261216_080000_page_copy_and_image_alt';

export const migrations = [
  {
    up: migration_20261215_061250_baseline.up,
    down: migration_20261215_061250_baseline.down,
    name: '20261215_061250_baseline',
  },
  {
    up: migration_20261215_061251_add_mfa.up,
    down: migration_20261215_061251_add_mfa.down,
    name: '20261215_061251_add_mfa',
  },
  {
    up: migration_20261215_090540_seo_tools.up,
    down: migration_20261215_090540_seo_tools.down,
    name: '20261215_090540_seo_tools'
  },
  {
    up: migration_20261216_070000_audit_logs.up,
    down: migration_20261216_070000_audit_logs.down,
    name: '20261216_070000_audit_logs'
  },
  {
    up: migration_20261216_080000_page_copy_and_image_alt.up,
    down: migration_20261216_080000_page_copy_and_image_alt.down,
    name: '20261216_080000_page_copy_and_image_alt'
  },
];
