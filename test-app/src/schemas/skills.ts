import type { CollectionDef } from "@eutobias/serenojs/config";

export const skills: CollectionDef = {
  "slug": "skills",
  "label": "Skills",
  "fields": [
    {
      "name": "title",
      "label": "Title",
      "type": "text",
      "localized": true
    },
    {
      "name": "content",
      "label": "Content",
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
