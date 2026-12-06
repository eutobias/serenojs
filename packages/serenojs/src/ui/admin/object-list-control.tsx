"use client";

import type { ReactNode } from "react";

import { FiArrowDown, FiArrowUp, FiPlus, FiTrash2 } from "react-icons/fi";

import { fieldDefault } from "../../core/schema.js";
import type { FieldDef, FieldValue, ObjectItem } from "../../core/types.js";
import { Box } from "../box.js";
import { Button, IconButton } from "../button.js";
import { FieldWrapper } from "../field-wrapper.js";
import { Text } from "../text.js";
import { useI18n } from "./i18n.js";

export type ObjectListControlProps = {
  field: FieldDef;
  value: ObjectItem[];
  error?: string | undefined;
  disabled?: boolean | undefined;
  onChange: (value: ObjectItem[]) => void;
  renderField: (
    field: FieldDef,
    value: FieldValue,
    onChange: (value: FieldValue) => void,
    idPrefix: string,
  ) => ReactNode;
};

function emptyItem(field: FieldDef): ObjectItem {
  const item: ObjectItem = {};
  for (const subfield of field.fields ?? []) {
    item[subfield.name] = fieldDefault(subfield);
  }
  return item;
}

/**
 * Repeater for `object-list` fields: each item is an object rendered from its
 * subfield descriptors, with add/remove/reorder controls.
 */
export const ObjectListControl = ({
  field,
  value,
  error,
  disabled,
  onChange,
  renderField,
}: ObjectListControlProps) => {
  const { t } = useI18n();
  const subfields = field.fields ?? [];

  const update = (index: number, name: string, next: FieldValue) => {
    onChange(
      value.map((item, i) =>
        i === index ? { ...item, [name]: next } : item,
      ),
    );
  };

  const remove = (index: number) =>
    onChange(value.filter((_, i) => i !== index));

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    const current = next[index];
    const swap = next[target];
    if (current === undefined || swap === undefined) return;
    next[index] = swap;
    next[target] = current;
    onChange(next);
  };

  return (
    <FieldWrapper
      label={field.label}
      required={field.required}
      help={field.help}
      error={error}
    >
      <Box className="flex-col gap-3">
        {value.length === 0 ? (
          <Text size="caption" className="text-gray-400">
            {t("list.empty")}
          </Text>
        ) : null}

        {value.map((item, index) => (
          <Box
            key={index}
            className="flex-col gap-3 rounded-md border border-gray-200 bg-gray-50 p-3"
          >
            <Box className="items-center justify-between gap-2">
              <Text
                size="caption"
                className="font-semibold uppercase tracking-wide text-gray-500"
              >
                {t("list.item", { index: index + 1 })}
              </Text>
              <Box className="items-center gap-1">
                <IconButton
                  type="button"
                  label={t("list.moveUp")}
                  disabled={disabled || index === 0}
                  onClick={() => move(index, -1)}
                >
                  <FiArrowUp aria-hidden />
                </IconButton>
                <IconButton
                  type="button"
                  label={t("list.moveDown")}
                  disabled={disabled || index === value.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <FiArrowDown aria-hidden />
                </IconButton>
                <IconButton
                  type="button"
                  label={t("list.remove")}
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  disabled={disabled}
                  onClick={() => remove(index)}
                >
                  <FiTrash2 aria-hidden />
                </IconButton>
              </Box>
            </Box>

            {subfields.map((subfield) =>
              renderField(
                subfield,
                item[subfield.name] ?? null,
                (next) => update(index, subfield.name, next),
                `${field.name}-${index}-`,
              ),
            )}
          </Box>
        ))}

        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled}
          onClick={() => onChange([...value, emptyItem(field)])}
        >
          <FiPlus aria-hidden className="mr-1.5" />
          {t("list.add")}
        </Button>
      </Box>
    </FieldWrapper>
  );
};
