import type { CollectionDef } from "@eutobias/serenojs/config";

export const projects: CollectionDef = {
  "slug": "projects",
  "label": "Projects",
  "fields": [
    {
      "name": "name",
      "label": "Name",
      "type": "text",
      "localized": true
    },
    {
      "name": "slug",
      "label": "Slug",
      "type": "text",
      "localized": true
    },
    {
      "name": "category",
      "label": "Category",
      "type": "text",
      "localized": true
    },
    {
      "name": "subtitle",
      "label": "Subtitle",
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
      "name": "frontend",
      "label": "Frontend",
      "type": "list",
      "localized": true
    },
    {
      "name": "backend",
      "label": "Backend",
      "type": "list",
      "localized": true
    },
    {
      "name": "role",
      "label": "Role",
      "type": "text",
      "localized": true
    },
    {
      "name": "teamSize",
      "label": "Team Size",
      "type": "text",
      "localized": true
    },
    {
      "name": "client",
      "label": "Client",
      "type": "text",
      "localized": true
    },
    {
      "name": "year",
      "label": "Year",
      "type": "text",
      "localized": false
    },
    {
      "name": "highlights",
      "label": "Highlights",
      "type": "list",
      "localized": true
    },
    {
      "name": "challenges",
      "label": "Challenges",
      "type": "list",
      "localized": true
    },
    {
      "name": "results",
      "label": "Results",
      "type": "list",
      "localized": true
    },
    {
      "name": "url",
      "label": "Url",
      "type": "text",
      "localized": false
    },
    {
      "name": "repo",
      "label": "Repo",
      "type": "text",
      "localized": false
    },
    {
      "name": "medias",
      "label": "Medias",
      "type": "media-list",
      "localized": false
    },
    {
      "name": "cover",
      "label": "Cover",
      "type": "media",
      "localized": false
    },
    {
      "name": "gallery",
      "label": "Gallery",
      "type": "media",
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
