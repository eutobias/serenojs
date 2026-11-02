import type { CollectionDef } from "@eutobias/serenojs/config";

export const todos: CollectionDef = {
  "slug": "todos",
  "label": "Todos",
  "fields": [
    {
      "name": "title",
      "label": "Title",
      "type": "text",
      "localized": false
    },
    {
      "name": "description",
      "label": "Description",
      "type": "text",
      "localized": false
    },
    {
      "name": "priority",
      "label": "Priority",
      "type": "text",
      "localized": false
    },
    {
      "name": "done",
      "label": "Done",
      "type": "boolean",
      "localized": false
    },
    {
      "name": "dueDate",
      "label": "Due Date",
      "type": "text",
      "localized": false
    }
  ]
};
