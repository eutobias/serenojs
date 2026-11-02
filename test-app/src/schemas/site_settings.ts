import type { CollectionDef } from "@eutobias/serenojs/config";

export const site_settings: CollectionDef = {
  "slug": "site_settings",
  "label": "Site Settings",
  "fields": [
    {
      "name": "siteName",
      "label": "Site Name",
      "type": "text",
      "localized": true
    },
    {
      "name": "description",
      "label": "Description",
      "type": "text",
      "localized": true
    },
    {
      "name": "contactEmail",
      "label": "Contact Email",
      "type": "text",
      "localized": false
    },
    {
      "name": "maintenance",
      "label": "Maintenance",
      "type": "boolean",
      "localized": false
    }
  ],
  "locales": [
    "pt",
    "en"
  ]
};
