import type { CollectionDef } from "@eutobias/serenojs/config";

export const messages: CollectionDef = {
  "slug": "messages",
  "label": "Messages",
  "fields": [
    {
      "name": "name",
      "label": "Name",
      "type": "text",
      "localized": true
    },
    {
      "name": "email",
      "label": "Email",
      "type": "text",
      "localized": true
    },
    {
      "name": "phone",
      "label": "Phone",
      "type": "text",
      "localized": true
    },
    {
      "name": "message",
      "label": "Message",
      "type": "text",
      "localized": true
    }
  ],
  "locales": [
    "pt"
  ]
};
