import type { CollectionDef } from "@eutobias/serenojs/config";

export const experiences: CollectionDef = {
  "slug": "experiences",
  "label": "Experiences",
  "fields": [
    {
      "name": "title",
      "label": "Title",
      "type": "text",
      "localized": true
    },
    {
      "name": "company",
      "label": "Company",
      "type": "text",
      "localized": true
    },
    {
      "name": "period",
      "label": "Period",
      "type": "text",
      "localized": false
    },
    {
      "name": "bullets",
      "label": "Bullets",
      "type": "text",
      "localized": true
    },
    {
      "name": "icon",
      "label": "Icon",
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
