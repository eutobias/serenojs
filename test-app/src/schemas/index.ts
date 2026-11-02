import type { CollectionDef } from "@eutobias/serenojs/config";

import { todos } from "./todos";
import { navigation } from "./navigation";
import { nav_links } from "./nav_links";
import { projects } from "./projects";
import { experiences } from "./experiences";
import { skills } from "./skills";
import { messages } from "./messages";
import { site_settings } from "./site_settings";

export { defaultLocale, localeLabel, locales } from "./locales";
export type { LocaleDef } from "./locales";

/** Title shown across the admin panel. */
export const schemaTitle = "SerenoJS";

/** Every collection available in the admin/API. */
export const collections: CollectionDef[] = [todos, navigation, nav_links, projects, experiences, skills, messages, site_settings];
