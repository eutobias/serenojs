import type { CollectionDef } from "@eutobias/serenojs/config";

export const navigation: CollectionDef = {
  "slug": "navigation",
  "label": "Navigation",
  "fields": [
    {
      "name": "siteName",
      "label": "Site Name",
      "type": "text",
      "localized": true
    },
    {
      "name": "ownerName",
      "label": "Owner Name",
      "type": "text",
      "localized": true
    },
    {
      "name": "tagline",
      "label": "Tagline",
      "type": "text",
      "localized": true
    },
    {
      "name": "email",
      "label": "Email",
      "type": "text",
      "localized": false
    }
  ],
  "locales": [
    "pt",
    "en"
  ]
};
