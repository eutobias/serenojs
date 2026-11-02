import type { CollectionDef } from "@eutobias/serenojs/config";

export const nav_links: CollectionDef = {
  "slug": "nav_links",
  "label": "Nav Links",
  "fields": [
    {
      "name": "label",
      "label": "Label",
      "type": "text",
      "localized": true
    },
    {
      "name": "href",
      "label": "Href",
      "type": "text",
      "localized": false
    },
    {
      "name": "icon",
      "label": "Icon",
      "type": "text",
      "localized": false
    },
    {
      "name": "section",
      "label": "Section",
      "type": "text",
      "localized": false
    },
    {
      "name": "order",
      "label": "Order",
      "type": "number",
      "localized": false
    }
  ],
  "locales": [
    "pt",
    "en"
  ]
};
