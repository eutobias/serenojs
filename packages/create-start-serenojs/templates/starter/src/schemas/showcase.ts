import type { CollectionDef } from "@eutobias/serenojs/config";

export const showcase: CollectionDef = {
  slug: "showcase",
  label: "Showcase",
  icon: "layout",
  description: "One example of every SerenoJS field type.",
  access: { read: "public", create: "public", update: "public", delete: "public" },
  list: ["id", "title", "category", "published", "rating", "releaseDate", "updatedAt"],
  fields: [
    {
      name: "title",
      label: "Title",
      type: "text",
      required: true,
      localized: false,
    },
    {
      name: "contactEmail",
      label: "Contact email",
      type: "email",
      localized: false,
    },
    {
      name: "summary",
      label: "Summary",
      type: "textarea",
      localized: false,
    },
    {
      name: "body",
      label: "Body",
      type: "richtext",
      localized: false,
    },
    {
      name: "rating",
      label: "Rating",
      type: "number",
      min: 0,
      max: 5,
      defaultValue: 3,
    },
    {
      name: "published",
      label: "Published",
      type: "boolean",
      defaultValue: true,
    },
    {
      name: "category",
      label: "Category",
      type: "select",
      defaultValue: "design",
      options: [
        { label: "Design", value: "design" },
        { label: "Engineering", value: "engineering" },
        { label: "Marketing", value: "marketing" },
      ],
    },
    {
      name: "releaseDate",
      label: "Release date",
      type: "date",
    },
    {
      name: "related",
      label: "Related items",
      type: "relation",
      relation: { to: "showcase", type: "many-to-many" },
    },
    {
      name: "cover",
      label: "Cover",
      type: "media",
      accept: ["image/*"],
    },
    {
      name: "gallery",
      label: "Gallery",
      type: "media-list",
      accept: ["image/*"],
    },
    {
      name: "features",
      label: "Features",
      type: "list",
      localized: false,
    },
    {
      name: "links",
      label: "Links",
      type: "object-list",
      localized: false,
      fields: [
        { name: "label", label: "Label", type: "text", required: true },
        { name: "url", label: "URL", type: "text" },
      ],
    },
  ],
};
