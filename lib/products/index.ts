import "server-only";
import { TursoProductRepository, TursoSettingsRepository } from "./turso";
import type { CatalogRepository, SettingsRepository } from "./repository";

/** Swap the implementation here (e.g. a repository that merges Turso + an external API) without touching the UI. */
export const catalog: CatalogRepository = new TursoProductRepository();
export const settingsRepo: SettingsRepository = new TursoSettingsRepository();
